import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, IsNull, Repository } from 'typeorm';
import { Comanda, EstadoComanda } from './entities/comanda.entity';
import { EstadoItem, OrdenItem } from '../ordenes/entities/orden-item.entity';
import { EstadoOrden, Orden } from '../ordenes/entities/orden.entity';
import { Producto } from '../carta/entities/producto.entity';
import { TiempoRealService } from '../tiempo-real/tiempo-real.service';
import { OrdenesService } from '../ordenes/ordenes.service';
import { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import { aVista, ComandaVista } from './comanda-vista';

// Orden permitido de los estados: no se puede saltar ni volver atrás
const SIGUIENTE: Record<EstadoComanda, EstadoComanda | null> = {
  [EstadoComanda.PENDIENTE]: EstadoComanda.EN_PREPARACION,
  [EstadoComanda.EN_PREPARACION]: EstadoComanda.LISTA,
  [EstadoComanda.LISTA]: EstadoComanda.ENTREGADA,
  [EstadoComanda.ENTREGADA]: null,
};

@Injectable()
export class ComandasService {
  constructor(
    @InjectRepository(Comanda)
    private readonly comandasRepo: Repository<Comanda>,
    private readonly dataSource: DataSource,
    private readonly tiempoReal: TiempoRealService,
    private readonly ordenesService: OrdenesService,
  ) {}

  // ---------- Enviar a cocina ----------

  async enviar(ordenId: number, usuario: UsuarioJwt): Promise<ComandaVista> {
    const comandaId = await this.dataSource.transaction(async (manager) => {
      const orden = await manager.findOneBy(Orden, { id: ordenId });
      if (!orden) throw new NotFoundException('Orden no encontrada');
      if (orden.estado !== EstadoOrden.ABIERTA) {
        throw new BadRequestException('La orden no está abierta');
      }

      // Ítems activos, que todavía no se enviaron...
      const pendientes = await manager.find(OrdenItem, {
        where: { ordenId, estado: EstadoItem.ACTIVO, comandaId: IsNull() },
      });
      // ...y que son de productos que van a cocina (las bebidas no)
      const productos = await manager.findBy(Producto, {
        id: In(pendientes.map((i) => i.productoId)),
      });
      const paraCocina = pendientes.filter(
        (i) => productos.find((p) => p.id === i.productoId)?.vaACocina,
      );

      if (paraCocina.length === 0) {
        throw new BadRequestException(
          'No hay comidas nuevas para enviar a cocina',
        );
      }

      const comanda = await manager.save(
        manager.create(Comanda, { ordenId, enviadaPor: { id: usuario.sub } }),
      );
      await manager.update(
        OrdenItem,
        paraCocina.map((i) => i.id),
        { comandaId: comanda.id },
      );
      return comanda.id;
    });

    const vista = await this.vistaPorId(comandaId);
    this.tiempoReal.comandaNueva(vista); // aparece en la cocina con sonido
    await this.ordenesService.notificarOrden(ordenId); // el salón ve los ítems como "enviados"
    return vista;
  }

  // ---------- Pantalla de cocina ----------

  // Comandas activas, de la más vieja a la más nueva (orden de llegada)
  async activas(): Promise<ComandaVista[]> {
    const comandas = await this.comandasRepo.find({
      where: {
        estado: In([
          EstadoComanda.PENDIENTE,
          EstadoComanda.EN_PREPARACION,
          EstadoComanda.LISTA,
        ]),
      },
      relations: { orden: { mesa: true }, items: true },
      order: { enviadaEn: 'ASC' },
    });
    return comandas.map(aVista);
  }

  // Comandas de una cuenta que todavía no se entregaron.
  // Las ve el mozo en el panel de la mesa (para tocar "Entregado").
  async deOrden(ordenId: number): Promise<ComandaVista[]> {
    const comandas = await this.comandasRepo.find({
      where: {
        ordenId,
        estado: In([
          EstadoComanda.PENDIENTE,
          EstadoComanda.EN_PREPARACION,
          EstadoComanda.LISTA,
        ]),
      },
      relations: { orden: { mesa: true }, items: true },
      order: { enviadaEn: 'ASC' },
    });
    return comandas.map(aVista);
  }

  // Cocina: PENDIENTE -> EN_PREPARACION -> LISTA
  async cambiarEstado(
    id: number,
    nuevo: EstadoComanda.EN_PREPARACION | EstadoComanda.LISTA,
    usuario: UsuarioJwt,
  ): Promise<ComandaVista> {
    const comanda = await this.buscar(id);
    this.validarPaso(comanda.estado, nuevo);

    comanda.estado = nuevo;
    if (nuevo === EstadoComanda.EN_PREPARACION) comanda.iniciadaEn = new Date();
    if (nuevo === EstadoComanda.LISTA) {
      comanda.listaEn = new Date();
      comanda.listaPor = { id: usuario.sub } as Comanda['listaPor'];
    }
    await this.comandasRepo.save(comanda);

    const vista = await this.vistaPorId(id);
    this.tiempoReal.comandaEstado(vista);
    if (nuevo === EstadoComanda.LISTA) this.tiempoReal.comandaLista(vista);
    return vista;
  }

  // Salón: LISTA -> ENTREGADA (el mozo la llevó)
  async entregar(id: number): Promise<ComandaVista> {
    const comanda = await this.buscar(id);
    this.validarPaso(comanda.estado, EstadoComanda.ENTREGADA);

    comanda.estado = EstadoComanda.ENTREGADA;
    comanda.entregadaEn = new Date();
    await this.comandasRepo.save(comanda);

    const vista = await this.vistaPorId(id);
    this.tiempoReal.comandaEstado(vista); // desaparece de la cocina
    return vista;
  }

  // ---------- Ayudantes ----------

  private validarPaso(actual: EstadoComanda, nuevo: EstadoComanda) {
    if (SIGUIENTE[actual] !== nuevo) {
      throw new BadRequestException(
        `No se puede pasar de ${actual} a ${nuevo}`,
      );
    }
  }

  private async buscar(id: number): Promise<Comanda> {
    const comanda = await this.comandasRepo.findOneBy({ id });
    if (!comanda) throw new NotFoundException('Comanda no encontrada');
    return comanda;
  }

  private async vistaPorId(id: number): Promise<ComandaVista> {
    const comanda = await this.comandasRepo.findOne({
      where: { id },
      relations: { orden: { mesa: true }, items: true },
    });
    if (!comanda) throw new NotFoundException('Comanda no encontrada');
    return aVista(comanda);
  }
}
