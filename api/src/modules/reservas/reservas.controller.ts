import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ReservasService } from './reservas.service';
import {
  ActualizarReservaDto,
  CrearReservaDto,
  FiltroReservasDto,
  MesasLibresDto,
} from './dto/reserva.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import { TurnoActual } from '../../common/decorators/turno-actual.decorator';
import { Auditar } from '../../common/decorators/auditar.decorator';
import { TurnoAbiertoGuard } from '../../common/guards/turno-abierto.guard';
import { Rol } from '../../common/enums/rol.enum';
import { hoyArgentina } from '../../common/utils/fechas';
import { Reserva } from './entities/reserva.entity';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import type { Turno } from '../turnos/entities/turno.entity';

@ApiTags('Reservas')
@ApiBearerAuth()
@Roles(Rol.DUENO, Rol.ENCARGADO)
@Controller('reservas')
export class ReservasController {
  constructor(private readonly reservasService: ReservasService) {}

  // GET /api/reservas?fecha=2026-12-12 -> la agenda del día
  @Get()
  listar(@Query() filtro: FiltroReservasDto) {
    return this.reservasService.listarDelDia(filtro.fecha ?? hoyArgentina());
  }

  // GET /api/reservas/mesas-libres?fechaHora=...&personas=4
  // (va ANTES de ':id' para que "mesas-libres" no se lea como un id)
  @Get('mesas-libres')
  mesasLibres(@Query() dto: MesasLibresDto) {
    return this.reservasService.mesasLibres(
      new Date(dto.fechaHora),
      dto.personas,
    );
  }

  // GET /api/reservas/mesa/4/proxima -> la reserva de esa mesa para ahora (o null).
  // También la puede ver el mozo.
  @Roles(Rol.DUENO, Rol.ENCARGADO, Rol.MOZO)
  @Get('mesa/:mesaId/proxima')
  async proximaDeMesa(@Param('mesaId', ParseIntPipe) mesaId: number) {
    return { reserva: await this.reservasService.proximaDeMesa(mesaId) };
  }

  @Get(':id')
  buscar(@Param('id', ParseIntPipe) id: number) {
    return this.reservasService.buscarPorId(id);
  }

  @Auditar({ accion: 'CREAR_RESERVA', entidad: Reserva })
  @Post()
  crear(@Body() dto: CrearReservaDto, @UsuarioActual() usuario: UsuarioJwt) {
    return this.reservasService.crear(dto, usuario);
  }

  @Auditar({ accion: 'EDITAR_RESERVA', entidad: Reserva })
  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarReservaDto,
  ) {
    return this.reservasService.actualizar(id, dto);
  }

  // El cliente llegó: abre la cuenta en la mesa (también lo puede hacer el mozo)
  @Roles(Rol.DUENO, Rol.ENCARGADO, Rol.MOZO)
  @UseGuards(TurnoAbiertoGuard)
  @Post(':id/sentar')
  sentar(
    @Param('id', ParseIntPipe) id: number,
    @UsuarioActual() usuario: UsuarioJwt,
    @TurnoActual() turno: Turno,
  ) {
    return this.reservasService.sentar(id, usuario, turno);
  }

  @Auditar({ accion: 'CANCELAR_RESERVA', entidad: Reserva })
  @Post(':id/cancelar')
  cancelar(@Param('id', ParseIntPipe) id: number) {
    return this.reservasService.cancelar(id);
  }

  @Auditar({ accion: 'RESERVA_NO_VINO', entidad: Reserva })
  @Post(':id/no-vino')
  noVino(@Param('id', ParseIntPipe) id: number) {
    return this.reservasService.noVino(id);
  }
}
