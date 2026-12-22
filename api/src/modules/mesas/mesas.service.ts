import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { DataSource, MoreThanOrEqual, Repository } from 'typeorm';
import * as QRCode from 'qrcode';
import { EstadoMesa, Mesa } from './entities/mesa.entity';
import { EstadoReserva, Reserva } from '../reservas/entities/reserva.entity';
import {
  ActualizarMesaDto,
  CrearMesaDto,
  PosicionMesaDto,
} from './dto/mesa.dto';

// Genera un código aleatorio de 12 caracteres, seguro para usar en una URL
export function generarQrToken(): string {
  return randomBytes(9).toString('base64url');
}

@Injectable()
export class MesasService {
  constructor(
    @InjectRepository(Mesa)
    private readonly mesasRepo: Repository<Mesa>,
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  listar(): Promise<Mesa[]> {
    return this.mesasRepo.find({
      where: { activa: true },
      order: { numero: 'ASC' },
    });
  }

  async buscarPorId(id: number): Promise<Mesa> {
    const mesa = await this.mesasRepo.findOne({ where: { id } });
    if (!mesa) throw new NotFoundException('Mesa no encontrada');
    return mesa;
  }

  // La usa la carta pública: busca la mesa por el código del QR
  async buscarPorQrToken(qrToken: string): Promise<Mesa> {
    const mesa = await this.mesasRepo.findOne({
      where: { qrToken, activa: true },
    });
    if (!mesa) throw new NotFoundException('Código QR inválido');
    return mesa;
  }

  async crear(dto: CrearMesaDto): Promise<Mesa> {
    // Si ese número era de una mesa eliminada, se la "revive" con los datos nuevos
    // (el número no se puede repetir en la base, aunque la mesa esté eliminada).
    // Lleva un QR nuevo: el que estaba impreso antes no vuelve a funcionar.
    const eliminada = await this.mesasRepo.findOne({
      where: { numero: dto.numero, activa: false },
    });
    if (eliminada) {
      Object.assign(eliminada, dto, {
        activa: true,
        estado: EstadoMesa.LIBRE,
        qrToken: generarQrToken(),
      });
      return this.mesasRepo.save(eliminada);
    }

    await this.validarNumeroLibre(dto.numero);
    return this.mesasRepo.save(
      this.mesasRepo.create({ ...dto, qrToken: generarQrToken() }),
    );
  }

  async actualizar(id: number, dto: ActualizarMesaDto): Promise<Mesa> {
    const mesa = await this.buscarPorId(id);
    if (dto.numero !== undefined && dto.numero !== mesa.numero) {
      await this.validarNumeroLibre(dto.numero);
    }
    if (dto.activa === false && mesa.activa)
      await this.validarQueSePuedeEliminar(mesa);
    Object.assign(mesa, dto);
    return this.mesasRepo.save(mesa);
  }

  // Guarda todas las posiciones del croquis en una sola transacción:
  // o se guardan todas, o ninguna.
  async guardarPosiciones(posiciones: PosicionMesaDto[]): Promise<Mesa[]> {
    await this.dataSource.transaction(async (manager) => {
      for (const p of posiciones) {
        const resultado = await manager.update(Mesa, p.id, {
          posX: p.posX,
          posY: p.posY,
        });
        if (resultado.affected === 0) {
          throw new NotFoundException(`No existe la mesa con id ${p.id}`);
        }
      }
    });
    return this.listar();
  }

  // Nuevo código: el QR impreso anterior deja de funcionar
  async regenerarQr(id: number): Promise<Mesa> {
    const mesa = await this.buscarPorId(id);
    mesa.qrToken = generarQrToken();
    return this.mesasRepo.save(mesa);
  }

  // URL que abre el cliente al escanear (la pantalla de Angular)
  urlCarta(mesa: Mesa): string {
    const base = this.config.get<string>('CARTA_URL_BASE');
    return `${base}/carta/${mesa.qrToken}`;
  }

  // Imagen PNG del QR, lista para imprimir
  async generarImagenQr(id: number): Promise<Buffer> {
    const mesa = await this.buscarPorId(id);
    return QRCode.toBuffer(this.urlCarta(mesa), { width: 600, margin: 2 });
  }

  // Una mesa con gente o con reservas pendientes no se puede eliminar
  private async validarQueSePuedeEliminar(mesa: Mesa) {
    if (mesa.estado === EstadoMesa.OCUPADA) {
      throw new ConflictException(
        `La mesa ${mesa.numero} está ocupada: cerrala antes de eliminarla`,
      );
    }
    const reservas = await this.dataSource.getRepository(Reserva).count({
      where: {
        mesaId: mesa.id,
        estado: EstadoReserva.CONFIRMADA,
        fechaHora: MoreThanOrEqual(new Date(Date.now() - 3 * 60 * 60 * 1000)),
      },
    });
    if (reservas > 0) {
      throw new ConflictException(
        `La mesa ${mesa.numero} tiene reservas pendientes: cambialas de mesa o cancelalas antes`,
      );
    }
  }

  private async validarNumeroLibre(numero: number) {
    if (await this.mesasRepo.findOne({ where: { numero } })) {
      throw new ConflictException(`Ya existe la mesa ${numero}`);
    }
  }
}
