import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiProduces, ApiTags } from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { ReportesService } from './reportes.service';
import {
  AnularTicketDto,
  EmitirTicketDto,
  FechaDto,
  RegistrarPagosDto,
} from './dto/caja.dto';
import { ticketHtml } from './ticket-html';
import { Roles } from '../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import { TurnoActual } from '../../common/decorators/turno-actual.decorator';
import { Auditar } from '../../common/decorators/auditar.decorator';
import { TurnoAbiertoGuard } from '../../common/guards/turno-abierto.guard';
import { Rol } from '../../common/enums/rol.enum';
import { hoyArgentina } from '../../common/utils/fechas';
import { Orden } from '../ordenes/entities/orden.entity';
import { Ticket } from './entities/ticket.entity';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import type { Turno } from '../turnos/entities/turno.entity';

@ApiTags('Caja')
@ApiBearerAuth()
@Roles(Rol.DUENO, Rol.ENCARGADO)
@Controller()
export class CajaController {
  constructor(
    private readonly ticketsService: TicketsService,
    private readonly reportesService: ReportesService,
  ) {}

  // POST /api/ordenes/7/ticket -> el cliente pidió la cuenta
  @Auditar({ accion: 'EMITIR_TICKET', entidad: Orden })
  @UseGuards(TurnoAbiertoGuard)
  @Post('ordenes/:id/ticket')
  emitir(
    @Param('id', ParseIntPipe) ordenId: number,
    @Body() dto: EmitirTicketDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @TurnoActual() turno: Turno,
  ) {
    return this.ticketsService.emitir(
      ordenId,
      dto.descuento ?? 0,
      usuario,
      turno,
    );
  }

  // GET /api/ordenes/7/ticket -> el ticket vigente de esa cuenta (o null)
  @Roles(Rol.DUENO, Rol.ENCARGADO, Rol.MOZO)
  @Get('ordenes/:id/ticket')
  async deOrden(@Param('id', ParseIntPipe) ordenId: number) {
    return { ticket: await this.ticketsService.deOrden(ordenId) };
  }

  // POST /api/tickets/5/pagos -> cobrar (uno o varios medios)
  @Auditar({ accion: 'COBRAR_TICKET', entidad: Ticket })
  @UseGuards(TurnoAbiertoGuard)
  @Post('tickets/:id/pagos')
  cobrar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegistrarPagosDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @TurnoActual() turno: Turno,
  ) {
    return this.ticketsService.registrarPagos(id, dto.pagos, usuario, turno);
  }

  @Get('tickets/:id')
  buscar(@Param('id', ParseIntPipe) id: number) {
    return this.ticketsService.buscarPorId(id);
  }

  // GET /api/tickets/5/imprimir -> página de 80 mm lista para imprimir
  @Get('tickets/:id/imprimir')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @ApiProduces('text/html')
  async imprimir(@Param('id', ParseIntPipe) id: number) {
    return ticketHtml(await this.ticketsService.buscarPorId(id));
  }

  @Auditar({ accion: 'ANULAR_TICKET', entidad: Ticket })
  @Post('tickets/:id/anular')
  anular(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AnularTicketDto,
    @UsuarioActual() usuario: UsuarioJwt,
  ) {
    return this.ticketsService.anular(id, dto.motivo, usuario);
  }

  // GET /api/reportes/ventas-diarias?fecha=2026-12-12
  @Get('reportes/ventas-diarias')
  ventas(@Query() dto: FechaDto) {
    return this.reportesService.ventasDelDia(dto.fecha ?? hoyArgentina());
  }

  // GET /api/reportes/turnos/3 -> arqueo del turno
  @Get('reportes/turnos/:id')
  arqueo(@Param('id', ParseIntPipe) id: number) {
    return this.reportesService.arqueoTurno(id);
  }
}
