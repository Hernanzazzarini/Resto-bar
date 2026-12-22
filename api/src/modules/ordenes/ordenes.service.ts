import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { EstadoOrden, Orden, TipoOrden } from './entities/orden.entity';
import { EstadoItem, OrdenItem } from './entities/orden-item.entity';
import { EstadoMesa, Mesa } from '../mesas/entities/mesa.entity';
import { Producto } from '../carta/entities/producto.entity';
import { Turno } from '../turnos/entities/turno.entity';
import { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import {
  AbrirOrdenDto,
  ActualizarItemDto,
  ItemNuevoDto,
} from './dto/orden.dto';
import { TiempoRealService } from '../tiempo-real/tiempo-real.service';
import { Comanda } from '../cocina/entities/comanda.entity';
import { aVista } from '../cocina/comanda-vista';
import { EstadoTicket, Ticket } from '../caja/entities/ticket.entity';

@Injectable()
export class OrdenesService {
  constructor(
    @InjectRepository(Orden)
    private readonly ordenesRepo: Repository<Orden>,
    private readonly dataSource: DataSource,
    private readonly tiempoReal: TiempoRealService,
  ) {}

  // ---------- Consultas ----------

  async buscarPorId(id: number): Promise<Orden> {
    const orden = await this.ordenesRepo.findOne({
      where: { id },
      relations: { mesa: true, abiertaPor: true, items: true },
      order: { items: { id: 'ASC' } }, // en el orden en que se cargaron
    });
    if (!orden) throw new NotFoundException('Orden no encontrada');
    return orden;
  }

  // La orden abierta de una mesa (o null si la mesa está libre)
  async abiertaDeMesa(mesaId: number): Promise<Orden | null> {
    const orden = await this.ordenesRepo.findOne({
      where: { mesa: { id: mesaId }, estado: EstadoOrden.ABIERTA },
    });
    return orden ? this.buscarPorId(orden.id) : null;
  }

  listarAbiertas(): Promise<Orden[]> {
    return this.ordenesRepo.find({
      where: { estado: EstadoOrden.ABIERTA },
      relations: { mesa: true, abiertaPor: true },
      order: { abiertaEn: 'ASC' },
    });
  }

  // ---------- Abrir mesa ----------

  async abrir(
    dto: AbrirOrdenDto,
    usuario: UsuarioJwt,
    turno: Turno,
  ): Promise<Orden> {
    const id = await this.dataSource.transaction(async (manager) => {
      // Bloquea la fila de la mesa mientras dura la transacción:
      // si dos mozos tocan la misma mesa a la vez, el segundo espera
      const mesa = await manager.findOne(Mesa, {
        where: { id: dto.mesaId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!mesa || !mesa.activa)
        throw new NotFoundException('Mesa no encontrada');
      if (mesa.estado === EstadoMesa.OCUPADA) {
        throw new ConflictException(`La mesa ${mesa.numero} ya está ocupada`);
      }

      const orden = await manager.save(
        manager.create(Orden, {
          tipo: TipoOrden.MESA,
          mesa: { id: mesa.id },
          comensales: dto.comensales ?? 1,
          turno: { id: turno.id },
          abiertaPor: { id: usuario.sub },
        }),
      );

      await manager.update(Mesa, mesa.id, { estado: EstadoMesa.OCUPADA });
      return orden.id;
    });

    // Recién DESPUÉS de guardar, se avisa a todas las pantallas
    const orden = await this.buscarPorId(id);
    this.tiempoReal.mesaCambio(orden.mesa!);
    this.tiempoReal.ordenActualizada(orden);
    return orden;
  }

  // ---------- Ítems ----------

  async agregarItems(
    ordenId: number,
    items: ItemNuevoDto[],
    usuario: UsuarioJwt,
  ) {
    await this.dataSource.transaction(async (manager) => {
      await this.ordenAbierta(manager, ordenId);

      // Trae todos los productos pedidos en una sola consulta
      const ids = [...new Set(items.map((i) => i.productoId))];
      const productos = await manager.findBy(Producto, { id: In(ids) });

      for (const item of items) {
        const producto = productos.find((p) => p.id === item.productoId);
        if (!producto) {
          throw new NotFoundException(
            `No existe el producto con id ${item.productoId}`,
          );
        }
        if (!producto.disponible) {
          throw new BadRequestException(
            `"${producto.nombre}" no está disponible`,
          );
        }

        await manager.save(
          manager.create(OrdenItem, {
            ordenId,
            productoId: producto.id,
            nombreProducto: producto.nombre, // copia
            precioUnitario: producto.precio, // copia
            cantidad: item.cantidad,
            subtotal: redondear(producto.precio * item.cantidad),
            notas: item.notas?.trim() || null,
            cargadoPor: { id: usuario.sub },
          }),
        );
      }

      await this.recalcularTotal(manager, ordenId);
    });

    return this.notificarOrden(ordenId);
  }

  async actualizarItem(
    ordenId: number,
    itemId: number,
    dto: ActualizarItemDto,
  ) {
    await this.dataSource.transaction(async (manager) => {
      await this.ordenAbierta(manager, ordenId);
      const item = await this.itemActivo(manager, ordenId, itemId);
      if (item.comandaId) {
        throw new BadRequestException(
          'Ese producto ya se envió a cocina: anulalo o cargá uno nuevo',
        );
      }

      if (dto.cantidad !== undefined) {
        item.cantidad = dto.cantidad;
        item.subtotal = redondear(item.precioUnitario * dto.cantidad);
      }
      if (dto.notas !== undefined) item.notas = dto.notas.trim() || null;

      await manager.save(item);
      await this.recalcularTotal(manager, ordenId);
    });

    return this.notificarOrden(ordenId);
  }

  // Anular NO borra: deja el renglón con estado ANULADO, motivo y quién lo hizo
  async anularItem(
    ordenId: number,
    itemId: number,
    motivo: string,
    usuario: UsuarioJwt,
  ) {
    const comandaId = await this.dataSource.transaction(async (manager) => {
      await this.ordenAbierta(manager, ordenId);
      const item = await this.itemActivo(manager, ordenId, itemId);

      item.estado = EstadoItem.ANULADO;
      item.motivoAnulacion = motivo.trim();
      item.anuladoPor = { id: usuario.sub } as OrdenItem['anuladoPor'];
      await manager.save(item);

      await this.recalcularTotal(manager, ordenId);
      return item.comandaId;
    });

    // Si ya estaba en la cocina, la cocina tiene que ver que se sacó
    if (comandaId) await this.notificarComanda(comandaId);
    return this.notificarOrden(ordenId);
  }
  // ---------- Anular la orden entera (mesa abierta por error) ----------

  async anularOrden(ordenId: number) {
    await this.dataSource.transaction(async (manager) => {
      const orden = await this.ordenAbierta(manager, ordenId);

      const activos = await manager.countBy(OrdenItem, {
        ordenId,
        estado: EstadoItem.ACTIVO,
      });
      if (activos > 0) {
        throw new BadRequestException(
          'La orden tiene productos cargados. Anulá los productos primero.',
        );
      }

      orden.estado = EstadoOrden.ANULADA;
      orden.cerradaEn = new Date();
      await manager.save(orden);

      if (orden.mesa) {
        await manager.update(Mesa, orden.mesa.id, { estado: EstadoMesa.LIBRE });
      }
    });

    const orden = await this.notificarOrden(ordenId);
    if (orden.mesa) this.tiempoReal.mesaCambio(orden.mesa);
    return orden;
  }

  // ---------- Ayudantes privados ----------
  // Busca la orden actualizada y la manda a todas las pantallas del salón.
  // Es pública porque también la usa la cocina al enviar una comanda.
  async notificarOrden(ordenId: number): Promise<Orden> {
    const orden = await this.buscarPorId(ordenId);
    this.tiempoReal.ordenActualizada(orden);
    return orden;
  }

  private async notificarComanda(comandaId: number) {
    const comanda = await this.dataSource.getRepository(Comanda).findOne({
      where: { id: comandaId },
      relations: { orden: { mesa: true }, items: true },
    });
    if (comanda) this.tiempoReal.comandaEstado(aVista(comanda));
  }

  private async ordenAbierta(
    manager: EntityManager,
    ordenId: number,
  ): Promise<Orden> {
    const orden = await manager.findOne(Orden, {
      where: { id: ordenId },
      relations: { mesa: true },
    });
    if (!orden) throw new NotFoundException('Orden no encontrada');
    if (orden.estado !== EstadoOrden.ABIERTA) {
      throw new BadRequestException('La orden no está abierta');
    }
    // Con el ticket ya emitido, la cuenta no se toca (hay que anular el ticket primero)
    const ticket = await manager.findOneBy(Ticket, {
      ordenId,
      estado: EstadoTicket.PENDIENTE,
    });
    if (ticket) {
      throw new BadRequestException(
        `Ya se emitió el ticket N° ${ticket.numero}. Anulalo para modificar la cuenta.`,
      );
    }
    return orden;
  }

  private async itemActivo(
    manager: EntityManager,
    ordenId: number,
    itemId: number,
  ) {
    const item = await manager.findOneBy(OrdenItem, { id: itemId, ordenId });
    if (!item) throw new NotFoundException('Ítem no encontrado en esta orden');
    if (item.estado === EstadoItem.ANULADO) {
      throw new BadRequestException('Ese ítem ya está anulado');
    }
    return item;
  }

  // El total lo calcula la BASE sumando los subtotales activos
  private async recalcularTotal(manager: EntityManager, ordenId: number) {
    const { suma } = await manager
      .createQueryBuilder(OrdenItem, 'i')
      .select('COALESCE(SUM(i.subtotal), 0)', 'suma')
      .where('i.orden_id = :ordenId', { ordenId })
      .andWhere('i.estado = :estado', { estado: EstadoItem.ACTIVO })
      .getRawOne();
    await manager.update(Orden, ordenId, { total: Number(suma) });
  }
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}
