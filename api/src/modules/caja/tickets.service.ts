import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, Repository } from 'typeorm';
import { DetalleTicket, EstadoTicket, Ticket } from './entities/ticket.entity';
import { Pago } from './entities/pago.entity';
import {
  EstadoOrden,
  Orden,
  TipoOrden,
} from '../ordenes/entities/orden.entity';
import { EstadoItem, OrdenItem } from '../ordenes/entities/orden-item.entity';
import { EstadoMesa, Mesa } from '../mesas/entities/mesa.entity';
import { Turno } from '../turnos/entities/turno.entity';
import { OrdenesService } from '../ordenes/ordenes.service';
import { TiempoRealService } from '../tiempo-real/tiempo-real.service';
import { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import { Rol } from '../../common/enums/rol.enum';
import { redondear } from '../../common/utils/fechas';
import { PagoDto } from './dto/caja.dto';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketsRepo: Repository<Ticket>,
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
    private readonly ordenesService: OrdenesService,
    private readonly tiempoReal: TiempoRealService,
  ) {}

  // ---------- Emitir el ticket (el cliente pidió la cuenta) ----------

  async emitir(
    ordenId: number,
    descuento: number,
    usuario: UsuarioJwt,
    turno: Turno,
  ) {
    const ticketId = await this.dataSource.transaction(async (manager) => {
      const orden = await manager.findOne(Orden, {
        where: { id: ordenId },
        relations: { mesa: true, abiertaPor: true },
      });
      if (!orden) throw new NotFoundException('Orden no encontrada');
      if (orden.estado !== EstadoOrden.ABIERTA) {
        throw new BadRequestException('La orden no está abierta');
      }

      const pendiente = await manager.findOneBy(Ticket, {
        ordenId,
        estado: EstadoTicket.PENDIENTE,
      });
      if (pendiente) {
        throw new ConflictException(
          `Esta cuenta ya tiene el ticket N° ${pendiente.numero} esperando el pago`,
        );
      }

      const items = await manager.find(OrdenItem, {
        where: { ordenId, estado: EstadoItem.ACTIVO },
        order: { id: 'ASC' },
      });
      if (items.length === 0) {
        throw new BadRequestException('La cuenta no tiene productos');
      }

      const subtotal = redondear(
        items.reduce((suma, i) => suma + i.subtotal, 0),
      );
      if (descuento > subtotal) {
        throw new BadRequestException(
          'El descuento no puede ser mayor que el total',
        );
      }

      // Número correlativo: el "lock" evita que dos tickets salgan con el mismo número
      await manager.query('SELECT pg_advisory_xact_lock(4242)');
      const { ultimo } = await manager
        .createQueryBuilder(Ticket, 't')
        .select('COALESCE(MAX(t.numero), 0)', 'ultimo')
        .getRawOne();

      const turnoCompleto = await manager.findOne(Turno, {
        where: { id: turno.id },
      });

      const detalle: DetalleTicket = {
        local: {
          nombre: this.config.get<string>('LOCAL_NOMBRE') ?? 'Resto Bar',
          direccion: this.config.get<string>('LOCAL_DIRECCION') || null,
          cuit: this.config.get<string>('LOCAL_CUIT') || null,
        },
        tipo: orden.tipo,
        mesa: orden.mesa?.numero ?? null,
        cliente:
          orden.tipo === TipoOrden.PARA_LLEVAR
            ? [orden.clienteApellido, orden.clienteNombre]
                .filter(Boolean)
                .join(', ')
            : null,
        comensales: orden.comensales,
        atendio: orden.abiertaPor.nombre,
        encargado: turnoCompleto?.abiertoPor.nombre ?? '',
        items: items.map((i) => ({
          cantidad: i.cantidad,
          nombre: i.nombreProducto,
          precioUnitario: i.precioUnitario,
          subtotal: i.subtotal,
        })),
      };

      const ticket = await manager.save(
        manager.create(Ticket, {
          numero: Number(ultimo) + 1,
          ordenId,
          turnoId: turno.id,
          subtotal,
          descuento,
          total: redondear(subtotal - descuento),
          detalle,
          emitidoPor: { id: usuario.sub },
        }),
      );
      return ticket.id;
    });

    // Avisa a todas las pantallas: la cuenta quedó bloqueada (ticket emitido)
    await this.ordenesService.notificarOrden(ordenId);
    return this.buscarPorId(ticketId);
  }

  // ---------- Cobrar ----------

  async registrarPagos(
    ticketId: number,
    pagos: PagoDto[],
    usuario: UsuarioJwt,
    turno: Turno,
  ) {
    const { ordenId, quedoPagado } = await this.dataSource.transaction(
      async (manager) => {
        const ticket = await manager.findOne(Ticket, {
          where: { id: ticketId },
          lock: { mode: 'pessimistic_write' }, // nadie más cobra este ticket a la vez
          loadEagerRelations: false, // el bloqueo no se puede combinar con relaciones
        });
        if (!ticket) throw new NotFoundException('Ticket no encontrado');
        if (ticket.estado !== EstadoTicket.PENDIENTE) {
          throw new BadRequestException(`El ticket está ${ticket.estado}`);
        }

        const yaPagado = await this.sumaPagos(manager, ticketId);
        const restante = redondear(ticket.total - yaPagado);
        const nuevo = redondear(pagos.reduce((suma, p) => suma + p.monto, 0));
        if (nuevo > restante) {
          throw new BadRequestException(
            `Los pagos ($${nuevo}) superan lo que falta cobrar ($${restante}). ` +
              'Si el cliente paga con más efectivo, cargá solo el total y dale el vuelto.',
          );
        }

        for (const p of pagos) {
          await manager.save(
            manager.create(Pago, {
              ticketId,
              medio: p.medio,
              monto: p.monto,
              turnoId: turno.id,
              cobradoPor: { id: usuario.sub },
            }),
          );
        }

        // ¿Se completó el total? Entonces se cierra todo
        const completo = redondear(yaPagado + nuevo) === ticket.total;
        if (completo) {
          await manager.update(Ticket, ticketId, {
            estado: EstadoTicket.PAGADO,
            pagadoEn: new Date(),
          });
          const orden = await manager.findOne(Orden, {
            where: { id: ticket.ordenId },
            relations: { mesa: true },
          });
          await manager.update(Orden, ticket.ordenId, {
            estado: EstadoOrden.CERRADA,
            cerradaEn: new Date(),
          });
          if (orden?.mesa) {
            await manager.update(Mesa, orden.mesa.id, {
              estado: EstadoMesa.LIBRE,
            });
          }
        }
        return { ordenId: ticket.ordenId, quedoPagado: completo };
      },
    );

    // Avisa a todas las pantallas (cuánto falta cobrar, o que la cuenta se cerró)
    const orden = await this.ordenesService.notificarOrden(ordenId);
    // Si se cobró todo, el croquis pinta la mesa como libre
    if (quedoPagado && orden.mesa) this.tiempoReal.mesaCambio(orden.mesa);
    return this.buscarPorId(ticketId);
  }

  // ---------- Anular ----------

  async anular(ticketId: number, motivo: string, usuario: UsuarioJwt) {
    const ticket = await this.buscarPorId(ticketId);
    if (ticket.estado === EstadoTicket.ANULADO) {
      throw new BadRequestException('El ticket ya está anulado');
    }
    if (ticket.estado === EstadoTicket.PAGADO && usuario.rol !== Rol.DUENO) {
      throw new ForbiddenException(
        'Solo el dueño puede anular un ticket ya cobrado',
      );
    }
    if (ticket.estado === EstadoTicket.PENDIENTE && ticket.pagos.length > 0) {
      throw new BadRequestException(
        'El ticket ya tiene pagos cargados: no se puede anular',
      );
    }
    // PENDIENTE: la cuenta vuelve a quedar editable (se puede corregir y emitir otro)
    // PAGADO: deja de contar en las ventas (la mesa no se reabre)
    await this.ticketsRepo.update(ticketId, {
      estado: EstadoTicket.ANULADO,
      motivoAnulacion: motivo.trim(),
    });
    // Avisa a todas las pantallas (si estaba pendiente, la cuenta se puede volver a editar)
    await this.ordenesService.notificarOrden(ticket.ordenId);
    return this.buscarPorId(ticketId);
  }

  // ---------- Consultas ----------

  async buscarPorId(id: number) {
    const ticket = await this.ticketsRepo.findOne({
      where: { id },
      relations: { pagos: true },
      order: { pagos: { id: 'ASC' } },
    });
    if (!ticket) throw new NotFoundException('Ticket no encontrado');
    const pagado = redondear(
      ticket.pagos.reduce((suma, p) => suma + p.monto, 0),
    );
    return { ...ticket, pagado, restante: redondear(ticket.total - pagado) };
  }

  // El ticket vigente de una orden (el último que no está anulado)
  async deOrden(ordenId: number) {
    const ticket = await this.ticketsRepo.findOne({
      where: { ordenId, estado: Not(EstadoTicket.ANULADO) },
      order: { id: 'DESC' },
    });
    return ticket ? this.buscarPorId(ticket.id) : null;
  }

  private async sumaPagos(manager: DataSource['manager'], ticketId: number) {
    const { suma } = await manager
      .createQueryBuilder(Pago, 'p')
      .select('COALESCE(SUM(p.monto), 0)', 'suma')
      .where('p.ticket_id = :ticketId', { ticketId })
      .getRawOne();
    return Number(suma);
  }
}
