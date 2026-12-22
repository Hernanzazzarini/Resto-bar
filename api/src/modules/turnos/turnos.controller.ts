import { Body, Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TurnosService } from './turnos.service';
import { AbrirTurnoDto } from './dto/abrir-turno.dto';
import { CerrarTurnoDto } from './dto/cerrar-turno.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import { Rol } from '../../common/enums/rol.enum';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import { Auditar } from '../../common/decorators/auditar.decorator';
import { Turno } from './entities/turno.entity';

@ApiTags('Turnos')
@ApiBearerAuth()
@Controller('turnos')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  // GET /api/turnos/actual -> cualquier usuario logueado puede ver si hay turno
  @Get('actual')
  async actual() {
    return { turno: await this.turnosService.obtenerAbierto() };
  }

  // POST /api/turnos/abrir
  @Roles(Rol.DUENO, Rol.ENCARGADO)
  @Auditar({ accion: 'ABRIR_TURNO', entidad: Turno })
  @Post('abrir')
  abrir(@Body() dto: AbrirTurnoDto, @UsuarioActual() usuario: UsuarioJwt) {
    return this.turnosService.abrir(dto, usuario);
  }

  // POST /api/turnos/:id/cerrar -> devuelve el arqueo
  @Roles(Rol.DUENO, Rol.ENCARGADO)
  @Auditar({ accion: 'CERRAR_TURNO', entidad: Turno })
  @Post(':id/cerrar')
  cerrar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CerrarTurnoDto,
    @UsuarioActual() usuario: UsuarioJwt,
  ) {
    return this.turnosService.cerrar(id, dto, usuario);
  }

  // GET /api/turnos -> historial (últimos 50)
  @Roles(Rol.DUENO, Rol.ENCARGADO)
  @Get()
  listar() {
    return this.turnosService.listar();
  }
}