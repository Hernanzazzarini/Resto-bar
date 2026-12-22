import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EstadoTurno, Turno } from './entities/turno.entity';
import { AbrirTurnoDto } from './dto/abrir-turno.dto';
import { CerrarTurnoDto } from './dto/cerrar-turno.dto';
import { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import { TiempoRealService } from '../tiempo-real/tiempo-real.service';

@Injectable()
export class TurnosService {
  constructor(
    @InjectRepository(Turno)
    private readonly turnosRepo: Repository<Turno>,
    private readonly tiempoReal: TiempoRealService,
  ) {}

  // Devuelve el turno abierto, o null si no hay ninguno
  obtenerAbierto(): Promise<Turno | null> {
    return this.turnosRepo.findOne({ where: { estado: EstadoTurno.ABIERTO } });
  }

  async abrir(dto: AbrirTurnoDto, usuario: UsuarioJwt): Promise<Turno> {
    const abierto = await this.obtenerAbierto();
    if (abierto) {
      throw new ConflictException(
        `Ya hay un turno abierto (N° ${abierto.id}, abierto por ${abierto.abiertoPor.nombre})`,
      );
    }

    const turno = this.turnosRepo.create({
      montoInicial: dto.montoInicial,
      abiertoPor: { id: usuario.sub }, // guarda QUIÉN lo abrió
    });
    const guardado = await this.turnosRepo.save(turno);
    const abiertoNuevo = await this.buscarPorId(guardado.id);
    this.tiempoReal.turnoCambio(abiertoNuevo); // avisa a todas las pantallas
    return abiertoNuevo;
  }

  async cerrar(
    id: number,
    dto: CerrarTurnoDto,
    usuario: UsuarioJwt,
  ): Promise<Turno> {
    const turno = await this.buscarPorId(id);
    if (turno.estado === EstadoTurno.CERRADO) {
      throw new BadRequestException('Ese turno ya está cerrado');
    }
    const abiertas = await this.ordenesAbiertas();
    if (abiertas > 0) {
      throw new BadRequestException(
        `Hay ${abiertas} cuenta(s) sin cobrar. Cobralas o anulalas antes de cerrar el turno.`,
      );
    }

    const cobradoEnEfectivo = await this.efectivoCobradoEnTurno(turno.id);
    const esperado = redondear(turno.montoInicial + cobradoEnEfectivo);

    turno.estado = EstadoTurno.CERRADO;
    turno.cerradoEn = new Date();
    turno.cerradoPor = { id: usuario.sub } as Turno['cerradoPor'];
    turno.efectivoEsperado = esperado;
    turno.efectivoDeclarado = dto.efectivoDeclarado;
    turno.diferencia = redondear(dto.efectivoDeclarado - esperado);
    turno.observaciones = dto.observaciones ?? null;

    await this.turnosRepo.save(turno);
    this.tiempoReal.turnoCambio(null); // ya no hay turno abierto
    return this.buscarPorId(turno.id);
  }

  listar(): Promise<Turno[]> {
    return this.turnosRepo.find({ order: { abiertoEn: 'DESC' }, take: 50 });
  }

  async buscarPorId(id: number): Promise<Turno> {
    const turno = await this.turnosRepo.findOne({ where: { id } });
    if (!turno) throw new NotFoundException('Turno no encontrado');
    return turno;
  }

  // Suma de los pagos en EFECTIVO del turno (sin contar tickets anulados)
  private async efectivoCobradoEnTurno(turnoId: number): Promise<number> {
    const [{ suma }] = await this.turnosRepo.query(
      `SELECT COALESCE(SUM(p.monto), 0) AS suma
         FROM pagos p
         JOIN tickets t ON t.id = p.ticket_id
        WHERE p.turno_id = $1 AND p.medio = 'EFECTIVO' AND t.estado <> 'ANULADO'`,
      [turnoId],
    );
    return Number(suma);
  }

  // Cuántas cuentas siguen abiertas (no se puede cerrar el turno con mesas sin cobrar)
  private async ordenesAbiertas(): Promise<number> {
    const [{ cantidad }] = await this.turnosRepo.query(
      `SELECT COUNT(*) AS cantidad FROM ordenes WHERE estado = 'ABIERTA'`,
    );
    return Number(cantidad);
  }
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}
