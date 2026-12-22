import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { EstadoTicket, Ticket } from './entities/ticket.entity';
import { Pago } from './entities/pago.entity';
import { Turno } from '../turnos/entities/turno.entity';
import { rangoDelDia, redondear } from '../../common/utils/fechas';

@Injectable()
export class ReportesService {
  constructor(
    @InjectRepository(Ticket) private readonly ticketsRepo: Repository<Ticket>,
    @InjectRepository(Pago) private readonly pagosRepo: Repository<Pago>,
    @InjectRepository(Turno) private readonly turnosRepo: Repository<Turno>,
  ) {}

  // Ventas de un día: los tickets COBRADOS ese día (hora argentina)
  async ventasDelDia(fecha: string) {
    const { desde, hasta } = rangoDelDia(fecha);
    const tickets = await this.ticketsRepo.find({
      where: { estado: EstadoTicket.PAGADO, pagadoEn: Between(desde, hasta) },
      relations: { pagos: true },
      order: { pagadoEn: 'ASC' },
    });
    const anulados = await this.ticketsRepo.count({
      where: { estado: EstadoTicket.ANULADO, emitidoEn: Between(desde, hasta) },
    });

    const pagos = tickets.flatMap((t) => t.pagos);
    return {
      fecha,
      cantidadTickets: tickets.length,
      total: redondear(tickets.reduce((s, t) => s + t.total, 0)),
      descuentos: redondear(tickets.reduce((s, t) => s + t.descuento, 0)),
      ticketPromedio: tickets.length
        ? redondear(tickets.reduce((s, t) => s + t.total, 0) / tickets.length)
        : 0,
      porMedio: agrupar(pagos, (p) => p.medio),
      porUsuario: agrupar(pagos, (p) => p.cobradoPor.nombre),
      anulados,
      tickets: tickets.map((t) => ({
        id: t.id,
        numero: t.numero,
        pagadoEn: t.pagadoEn,
        donde: t.detalle.mesa
          ? `Mesa ${t.detalle.mesa}`
          : `Para llevar · ${t.detalle.cliente}`,
        atendio: t.detalle.atendio,
        total: t.total,
        medios: t.pagos.map((p) => `${p.medio} ${p.monto}`).join(' + '),
        pagos: t.pagos.map((p) => ({ medio: p.medio, monto: p.monto })),
        cobradoPor: [...new Set(t.pagos.map((p) => p.cobradoPor.nombre))].join(
          ', ',
        ),
      })),
    };
  }

  // Arqueo de un turno: cuánto entró por cada medio y cuánto efectivo debería haber
  async arqueoTurno(turnoId: number) {
    const turno = await this.turnosRepo.findOne({ where: { id: turnoId } });
    if (!turno) throw new NotFoundException('Turno no encontrado');

    // Pagos del turno, solo de tickets que no se anularon
    const pagos = await this.pagosRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.cobradoPor', 'u')
      .innerJoin('p.ticket', 't')
      .where('p.turno_id = :turnoId', { turnoId })
      .andWhere('t.estado != :anulado', { anulado: EstadoTicket.ANULADO })
      .getMany();

    const porMedio = agrupar(pagos, (p) => p.medio);
    const efectivo = porMedio.find((m) => m.clave === 'EFECTIVO')?.total ?? 0;

    return {
      turno: {
        id: turno.id,
        estado: turno.estado,
        abiertoEn: turno.abiertoEn,
        cerradoEn: turno.cerradoEn,
        abiertoPor: turno.abiertoPor.nombre,
        cerradoPor: turno.cerradoPor?.nombre ?? null,
      },
      totalCobrado: redondear(pagos.reduce((s, p) => s + p.monto, 0)),
      porMedio,
      caja: {
        montoInicial: turno.montoInicial,
        efectivoCobrado: efectivo,
        efectivoEsperado: redondear(turno.montoInicial + efectivo),
        efectivoDeclarado: turno.efectivoDeclarado,
        diferencia: turno.diferencia,
      },
    };
  }
}

// Agrupa una lista y suma los montos: [{ clave: 'EFECTIVO', cantidad: 3, total: 45000 }, ...]
function agrupar<T extends { monto: number }>(
  lista: T[],
  clave: (x: T) => string,
) {
  const mapa = new Map<
    string,
    { clave: string; cantidad: number; total: number }
  >();
  for (const x of lista) {
    const k = clave(x);
    const g = mapa.get(k) ?? { clave: k, cantidad: 0, total: 0 };
    g.cantidad += 1;
    g.total = redondear(g.total + x.monto);
    mapa.set(k, g);
  }
  return [...mapa.values()].sort((a, b) => b.total - a.total);
}
