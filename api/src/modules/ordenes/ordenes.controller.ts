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
import { OrdenesService } from './ordenes.service';
import {
  AbrirOrdenDto,
  ActualizarItemDto,
  AgregarItemsDto,
  AnularDto,
} from './dto/orden.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import { TurnoActual } from '../../common/decorators/turno-actual.decorator';
import { TurnoAbiertoGuard } from '../../common/guards/turno-abierto.guard';
import { Rol } from '../../common/enums/rol.enum';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import type { Turno } from '../turnos/entities/turno.entity';
import { Auditar } from '../../common/decorators/auditar.decorator';
import { Orden } from './entities/orden.entity';
import { OrdenItem } from './entities/orden-item.entity';

// La cocina NO usa estas rutas: solo dueño, encargado y mozo
@ApiTags('Órdenes (mesas)')
@ApiBearerAuth()
@Roles(Rol.DUENO, Rol.ENCARGADO, Rol.MOZO)
@Controller('ordenes')
export class OrdenesController {
  constructor(private readonly ordenesService: OrdenesService) {}

  // GET /api/ordenes/abiertas -> todas las mesas consumiendo ahora
  @Get('abiertas')
  listarAbiertas() {
    return this.ordenesService.listarAbiertas();
  }

  // GET /api/ordenes/mesa/7 -> la orden abierta de la mesa 7 (o null)
  @Get('mesa/:mesaId')
  async deMesa(@Param('mesaId', ParseIntPipe) mesaId: number) {
    return { orden: await this.ordenesService.abiertaDeMesa(mesaId) };
  }

  @Get(':id')
  buscar(@Param('id', ParseIntPipe) id: number) {
    return this.ordenesService.buscarPorId(id);
  }

  // POST /api/ordenes -> abrir mesa (requiere turno abierto)
  @UseGuards(TurnoAbiertoGuard)
  @Post()
  abrir(
    @Body() dto: AbrirOrdenDto,
    @UsuarioActual() usuario: UsuarioJwt,
    @TurnoActual() turno: Turno,
  ) {
    return this.ordenesService.abrir(dto, usuario, turno);
  }

  // POST /api/ordenes/1/items -> cargar lo que pidió el cliente
  @UseGuards(TurnoAbiertoGuard)
  @Post(':id/items')
  agregarItems(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AgregarItemsDto,
    @UsuarioActual() usuario: UsuarioJwt,
  ) {
    return this.ordenesService.agregarItems(id, dto.items, usuario);
  }

  // PATCH /api/ordenes/1/items/3 -> cambiar cantidad o notas
  @UseGuards(TurnoAbiertoGuard)
  @Patch(':id/items/:itemId')
  actualizarItem(
    @Param('id', ParseIntPipe) id: number,
    @Param('itemId', ParseIntPipe) itemId: number,
    @Body() dto: ActualizarItemDto,
  ) {
    return this.ordenesService.actualizarItem(id, itemId, dto);
  }

  // POST /api/ordenes/1/items/3/anular -> solo dueño o encargado
  @Roles(Rol.DUENO, Rol.ENCARGADO)
  @UseGuards(TurnoAbiertoGuard)
  @Auditar({ accion: 'ANULAR_ITEM', entidad: OrdenItem, idParam: 'itemId' })
  @Post(':id/items/:itemId/anular')
  anularItem(
    @Param('id', ParseIntPipe) id: number,
    @Param('itemId', ParseIntPipe) itemId: number,
    @Body() dto: AnularDto,
    @UsuarioActual() usuario: UsuarioJwt,
  ) {
    return this.ordenesService.anularItem(id, itemId, dto.motivo, usuario);
  }

  // POST /api/ordenes/1/anular -> mesa abierta por error (sin productos)
  @Roles(Rol.DUENO, Rol.ENCARGADO)
  @UseGuards(TurnoAbiertoGuard)
  @Auditar({ accion: 'ANULAR_ORDEN', entidad: Orden })
  @Post(':id/anular')
  anularOrden(@Param('id', ParseIntPipe) id: number) {
    return this.ordenesService.anularOrden(id);
  }
}
