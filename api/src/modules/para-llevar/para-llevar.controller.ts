import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ParaLlevarService } from './para-llevar.service';
import { CrearParaLlevarDto, FiltroParaLlevarDto } from './dto/para-llevar.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import { TurnoActual } from '../../common/decorators/turno-actual.decorator';
import { TurnoAbiertoGuard } from '../../common/guards/turno-abierto.guard';
import { Rol } from '../../common/enums/rol.enum';
import { hoyArgentina } from '../../common/utils/fechas';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import type { Turno } from '../turnos/entities/turno.entity';

@ApiTags('Para llevar')
@ApiBearerAuth()
@Roles(Rol.DUENO, Rol.ENCARGADO)
@Controller('para-llevar')
export class ParaLlevarController {
  constructor(private readonly paraLlevarService: ParaLlevarService) {}

  // POST /api/para-llevar -> cargar un pedido que llegó por WhatsApp
  @UseGuards(TurnoAbiertoGuard)
  @Post()
  crear(
    @Body() dto: CrearParaLlevarDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @TurnoActual() turno: Turno,
  ) {
    return this.paraLlevarService.crear(dto, usuario, turno);
  }

  // GET /api/para-llevar?fecha=2026-12-12 -> la lista del panel "Para llevar · hoy"
  @Get()
  listar(@Query() filtro: FiltroParaLlevarDto) {
    return this.paraLlevarService.listarDelDia(filtro.fecha ?? hoyArgentina());
  }
}
