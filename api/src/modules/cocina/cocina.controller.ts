import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ComandasService } from './comandas.service';
import { CambiarEstadoComandaDto } from './dto/comanda.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import { TurnoAbiertoGuard } from '../../common/guards/turno-abierto.guard';
import { Rol } from '../../common/enums/rol.enum';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';

@ApiTags('Cocina')
@ApiBearerAuth()
@Controller()
export class CocinaController {
  constructor(private readonly comandasService: ComandasService) {}

  // POST /api/ordenes/7/comandas -> botón "Enviar a cocina" del salón
  @Roles(Rol.DUENO, Rol.ENCARGADO, Rol.MOZO)
  @UseGuards(TurnoAbiertoGuard)
  @Post('ordenes/:id/comandas')
  enviar(
    @Param('id', ParseIntPipe) ordenId: number,
    @UsuarioActual() usuario: UsuarioJwt,
  ) {
    return this.comandasService.enviar(ordenId, usuario);
  }

  // GET /api/ordenes/7/comandas -> pedidos de esa mesa que todavía no se entregaron
  @Roles(Rol.DUENO, Rol.ENCARGADO, Rol.MOZO)
  @Get('ordenes/:id/comandas')
  deOrden(@Param('id', ParseIntPipe) ordenId: number) {
    return this.comandasService.deOrden(ordenId);
  }

  // GET /api/cocina/comandas -> lo que muestra la pantalla de cocina al abrirse
  @Roles(Rol.DUENO, Rol.ENCARGADO, Rol.COCINA)
  @Get('cocina/comandas')
  activas() {
    return this.comandasService.activas();
  }

  // PATCH /api/comandas/3/estado -> botones "Empezar" y "Listo" de la cocina
  @Roles(Rol.DUENO, Rol.ENCARGADO, Rol.COCINA)
  @Patch('comandas/:id/estado')
  cambiarEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CambiarEstadoComandaDto,
    @UsuarioActual() usuario: UsuarioJwt,
  ) {
    return this.comandasService.cambiarEstado(id, dto.estado, usuario);
  }

  // PATCH /api/comandas/3/entregar -> botón "Entregado" del mozo
  @Roles(Rol.DUENO, Rol.ENCARGADO, Rol.MOZO)
  @Patch('comandas/:id/entregar')
  entregar(@Param('id', ParseIntPipe) id: number) {
    return this.comandasService.entregar(id);
  }
}
