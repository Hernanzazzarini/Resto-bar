import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Not, Repository } from 'typeorm';
import {
  EstadoOrden,
  Orden,
  TipoOrden,
} from '../ordenes/entities/orden.entity';
import { Comanda } from '../cocina/entities/comanda.entity';
import { EstadoTicket, Ticket } from '../caja/entities/ticket.entity';
import { Turno } from '../turnos/entities/turno.entity';
import { OrdenesService } from '../ordenes/ordenes.service';
import { ComandasService } from '../cocina/comandas.service';
import { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import { rangoDelDia } from '../../common/utils/fechas';
import { CrearParaLlevarDto } from './dto/para-llevar.dto';

@Injectable()
export class ParaLlevarService {
  constructor(
    @InjectRepository(Orden) private readonly ordenesRepo: Repository<Orden>,
    @InjectRepository(Comanda)
    private readonly comandasRepo: Repository<Comanda>,
    @InjectRepository(Ticket) private readonly ticketsRepo: Repository<Ticket>,
    private readonly ordenesService: OrdenesService,
    private readonly comandasService: ComandasService,
  ) {}

  // Crea el pedido, carga los productos y manda las comidas a la cocina
  async crear(dto: CrearParaLlevarDto, usuario: UsuarioJwt, turno: Turno) {
    // 1) La "cuenta" del pedido: una orden SIN mesa
    const orden = await this.ordenesRepo.save(
      this.ordenesRepo.create({
        tipo: TipoOrden.PARA_LLEVAR,
        mesa: null,
        comensales: 1,
        clienteNombre: dto.nombre.trim(),
        clienteApellido: dto.apellido.trim(),
        clienteTelefono: dto.telefono?.trim() || null,
        horaRetiro: new Date(dto.horaRetiro),
        turno: { id: turno.id },
        abiertaPor: { id: usuario.sub },
      }),
    );

    // 2) Los productos (se reutiliza lo mismo que usan las mesas)
    try {
      await this.ordenesService.agregarItems(orden.id, dto.items, usuario);
    } catch (error) {
      // Si un producto no existe o está agotado, el pedido no queda a medias
      await this.ordenesRepo.update(orden.id, {
        estado: EstadoOrden.ANULADA,
        cerradaEn: new Date(),
      });
      throw error;
    }

    // 3) A la cocina (si el pedido es solo de bebidas, no hay nada que mandar)
    try {
      await this.comandasService.enviar(orden.id, usuario);
    } catch (error) {
      if (!(error instanceof BadRequestException)) throw error;
    }

    return this.ordenesService.buscarPorId(orden.id);
  }

  // Lista del día con el estado de cada pedido: en cocina, listo, cobrado...
  async listarDelDia(fecha: string) {
    const { desde, hasta } = rangoDelDia(fecha);
    // Un arreglo en "where" funciona como "O": los del día (menos los anulados)
    // O los que siguen sin cobrar de días anteriores (para que no queden olvidados)
    const ordenes = await this.ordenesRepo.find({
      where: [
        {
          tipo: TipoOrden.PARA_LLEVAR,
          abiertaEn: Between(desde, hasta),
          estado: Not(EstadoOrden.ANULADA), // los que fallaron al cargarse no se muestran
        },
        { tipo: TipoOrden.PARA_LLEVAR, estado: EstadoOrden.ABIERTA },
      ],
      order: { horaRetiro: 'ASC' },
    });
    if (ordenes.length === 0) return [];

    const ids = ordenes.map((o) => o.id);
    const comandas = await this.comandasRepo.find({
      where: { ordenId: In(ids) },
      order: { id: 'DESC' },
    });
    const tickets = await this.ticketsRepo.find({
      where: { ordenId: In(ids) },
      order: { id: 'DESC' },
    });

    return ordenes.map((o) => {
      const comanda = comandas.find((c) => c.ordenId === o.id);
      const ticket = tickets.find(
        (t) => t.ordenId === o.id && t.estado !== EstadoTicket.ANULADO,
      );
      return {
        ordenId: o.id,
        cliente: `${o.clienteApellido}, ${o.clienteNombre}`,
        telefono: o.clienteTelefono,
        horaRetiro: o.horaRetiro,
        total: o.total,
        estadoOrden: o.estado, // ABIERTA / CERRADA (cobrado) / ANULADA
        cocina: comanda?.estado ?? null, // PENDIENTE / EN_PREPARACION / LISTA / ENTREGADA
        ticket: ticket
          ? { id: ticket.id, numero: ticket.numero, estado: ticket.estado }
          : null,
      };
    });
  }
}
