import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Between, In, Not, Repository } from 'typeorm';
import { EstadoReserva, Reserva } from './entities/reserva.entity';
import { EstadoMesa, Mesa } from '../mesas/entities/mesa.entity';
import { OrdenesService } from '../ordenes/ordenes.service';
import { TiempoRealService } from '../tiempo-real/tiempo-real.service';
import { Turno } from '../turnos/entities/turno.entity';
import { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import { rangoDelDia } from '../../common/utils/fechas';
import { ActualizarReservaDto, CrearReservaDto } from './dto/reserva.dto';

const MINUTO = 60 * 1000;

@Injectable()
export class ReservasService {
  private readonly logger = new Logger('Reservas');

  constructor(
    @InjectRepository(Reserva)
    private readonly reservasRepo: Repository<Reserva>,
    @InjectRepository(Mesa) private readonly mesasRepo: Repository<Mesa>,
    private readonly ordenesService: OrdenesService,
    private readonly tiempoReal: TiempoRealService,
    private readonly config: ConfigService,
  ) {}

  // Cuánto "ocupa" una reserva (por defecto 2 horas)
  private get duracionMs() {
    return Number(this.config.get('RESERVA_DURACION_MIN') ?? 120) * MINUTO;
  }

  // Cuánto antes la mesa se pinta como RESERVADA en el croquis (por defecto 60 min)
  private get avisoMs() {
    return Number(this.config.get('RESERVA_AVISO_MIN') ?? 60) * MINUTO;
  }

  // ---------- Consultas ----------

  listarDelDia(fecha: string): Promise<Reserva[]> {
    const { desde, hasta } = rangoDelDia(fecha);
    return this.reservasRepo.find({
      where: { fechaHora: Between(desde, hasta) },
      order: { fechaHora: 'ASC' },
    });
  }

  async buscarPorId(id: number): Promise<Reserva> {
    const reserva = await this.reservasRepo.findOne({ where: { id } });
    if (!reserva) throw new NotFoundException('Reserva no encontrada');
    return reserva;
  }

  // La reserva confirmada más cercana de una mesa: la que la pinta de azul en el croquis.
  // La ve el mozo al tocar una mesa reservada, para "sentar" al cliente cuando llega.
  proximaDeMesa(mesaId: number): Promise<Reserva | null> {
    const ahora = Date.now();
    return this.reservasRepo.findOne({
      where: {
        mesaId,
        estado: EstadoReserva.CONFIRMADA,
        fechaHora: Between(
          new Date(ahora - this.duracionMs),
          new Date(ahora + this.avisoMs),
        ),
      },
      order: { fechaHora: 'ASC' },
    });
  }

  // Mesas con lugar para esa cantidad de personas y sin otra reserva en ese horario
  async mesasLibres(fechaHora: Date, personas: number): Promise<Mesa[]> {
    const mesas = await this.mesasRepo.find({
      where: { activa: true },
      order: { numero: 'ASC' },
    });
    const ocupadas = await this.mesasConReservaCerca(fechaHora);
    return mesas.filter(
      (m) => m.capacidad >= personas && !ocupadas.includes(m.id),
    );
  }

  // ---------- Crear y editar ----------

  async crear(dto: CrearReservaDto, usuario: UsuarioJwt): Promise<Reserva> {
    const fechaHora = new Date(dto.fechaHora);
    await this.validar(dto.mesaId, fechaHora, dto.personas);

    const reserva = await this.reservasRepo.save(
      this.reservasRepo.create({
        nombre: dto.nombre.trim(),
        apellido: dto.apellido.trim(),
        telefono: dto.telefono?.trim() || null,
        fechaHora,
        personas: dto.personas,
        mesaId: dto.mesaId,
        notas: dto.notas?.trim() || null,
        creadaPor: { id: usuario.sub },
      }),
    );
    await this.actualizarMesasReservadas(); // por si la reserva es para dentro de un rato
    return this.buscarPorId(reserva.id);
  }

  async actualizar(id: number, dto: ActualizarReservaDto): Promise<Reserva> {
    const reserva = await this.reservaConfirmada(id);
    const mesaAnterior = reserva.mesaId;

    const fechaHora = dto.fechaHora
      ? new Date(dto.fechaHora)
      : reserva.fechaHora;
    const mesaId = dto.mesaId ?? reserva.mesaId;
    const personas = dto.personas ?? reserva.personas;
    if (dto.fechaHora || dto.mesaId || dto.personas) {
      await this.validar(mesaId, fechaHora, personas, id);
    }

    Object.assign(reserva, {
      ...dto,
      fechaHora,
      mesaId,
      mesa: undefined, // que tome el mesaId nuevo
    });
    await this.reservasRepo.save(reserva);

    await this.liberarSiNoTieneReservas(mesaAnterior);
    await this.actualizarMesasReservadas();
    return this.buscarPorId(id);
  }

  // ---------- Cambios de estado ----------

  // El cliente llegó: se abre la cuenta en la mesa reservada
  async sentar(id: number, usuario: UsuarioJwt, turno: Turno) {
    const reserva = await this.reservaConfirmada(id);
    const orden = await this.ordenesService.abrir(
      { mesaId: reserva.mesaId, comensales: reserva.personas },
      usuario,
      turno,
    );
    await this.reservasRepo.update(id, {
      estado: EstadoReserva.SENTADA,
      ordenId: orden.id,
    });
    return { reserva: await this.buscarPorId(id), orden };
  }

  async cancelar(id: number) {
    return this.terminar(id, EstadoReserva.CANCELADA);
  }

  async noVino(id: number) {
    return this.terminar(id, EstadoReserva.NO_VINO);
  }

  private async terminar(id: number, estado: EstadoReserva) {
    const reserva = await this.reservaConfirmada(id);
    await this.reservasRepo.update(id, { estado });
    await this.liberarSiNoTieneReservas(reserva.mesaId);
    return this.buscarPorId(id);
  }

  // ---------- Tarea automática: se ejecuta sola cada minuto ----------

  // Pinta como RESERVADA las mesas libres que tienen una reserva en la próxima hora
  @Cron(CronExpression.EVERY_MINUTE)
  async actualizarMesasReservadas() {
    const ahora = Date.now();
    const proximas = await this.reservasRepo.find({
      where: {
        estado: EstadoReserva.CONFIRMADA,
        fechaHora: Between(
          new Date(ahora - this.duracionMs),
          new Date(ahora + this.avisoMs),
        ),
      },
    });
    const ids = [...new Set(proximas.map((r) => r.mesaId))];
    if (ids.length === 0) return;

    const aReservar = await this.mesasRepo.find({
      where: { id: In(ids), estado: EstadoMesa.LIBRE },
    });
    for (const mesa of aReservar) {
      await this.mesasRepo.update(mesa.id, { estado: EstadoMesa.RESERVADA });
      this.tiempoReal.mesaCambio({ ...mesa, estado: EstadoMesa.RESERVADA });
      this.logger.log(`Mesa ${mesa.numero} marcada como RESERVADA`);
    }
  }

  // ---------- Ayudantes ----------

  private async validar(
    mesaId: number,
    fechaHora: Date,
    personas: number,
    reservaId?: number,
  ) {
    if (fechaHora.getTime() < Date.now() - 15 * MINUTO) {
      throw new BadRequestException('La fecha y hora ya pasó');
    }
    const mesa = await this.mesasRepo.findOne({
      where: { id: mesaId, activa: true },
    });
    if (!mesa) throw new NotFoundException('Mesa no encontrada');
    if (personas > mesa.capacidad) {
      throw new BadRequestException(
        `La mesa ${mesa.numero} es para ${mesa.capacidad} personas y la reserva es de ${personas}`,
      );
    }
    const choca = await this.reservasRepo.findOne({
      where: {
        mesaId,
        estado: EstadoReserva.CONFIRMADA,
        fechaHora: Between(
          new Date(fechaHora.getTime() - this.duracionMs + 1),
          new Date(fechaHora.getTime() + this.duracionMs - 1),
        ),
        ...(reservaId ? { id: Not(reservaId) } : {}),
      },
    });
    if (choca) {
      const hora = choca.fechaHora.toLocaleTimeString('es-AR', {
        timeZone: 'America/Argentina/Cordoba',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      throw new ConflictException(
        `La mesa ${mesa.numero} ya está reservada a las ${hora} (${choca.apellido})`,
      );
    }
  }

  // IDs de mesas con una reserva confirmada que se superpone con ese horario
  private async mesasConReservaCerca(fechaHora: Date): Promise<number[]> {
    const reservas = await this.reservasRepo.find({
      where: {
        estado: EstadoReserva.CONFIRMADA,
        fechaHora: Between(
          new Date(fechaHora.getTime() - this.duracionMs + 1),
          new Date(fechaHora.getTime() + this.duracionMs - 1),
        ),
      },
    });
    return reservas.map((r) => r.mesaId);
  }

  private async reservaConfirmada(id: number): Promise<Reserva> {
    const reserva = await this.buscarPorId(id);
    if (reserva.estado !== EstadoReserva.CONFIRMADA) {
      throw new BadRequestException(`La reserva está ${reserva.estado}`);
    }
    return reserva;
  }

  // Si la mesa estaba RESERVADA y ya no le queda ninguna reserva cerca, vuelve a LIBRE
  private async liberarSiNoTieneReservas(mesaId: number) {
    const mesa = await this.mesasRepo.findOne({ where: { id: mesaId } });
    if (!mesa || mesa.estado !== EstadoMesa.RESERVADA) return;

    const ahora = Date.now();
    const quedan = await this.reservasRepo.count({
      where: {
        mesaId,
        estado: EstadoReserva.CONFIRMADA,
        fechaHora: Between(
          new Date(ahora - this.duracionMs),
          new Date(ahora + this.avisoMs),
        ),
      },
    });
    if (quedan === 0) {
      await this.mesasRepo.update(mesaId, { estado: EstadoMesa.LIBRE });
      this.tiempoReal.mesaCambio({ ...mesa, estado: EstadoMesa.LIBRE });
    }
  }
}
