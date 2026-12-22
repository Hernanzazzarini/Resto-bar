import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UsuariosService } from './usuarios.service';
import { CrearUsuarioDto } from './dto/crear-usuario.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol } from '../../common/enums/rol.enum';
import { Auditar } from '../../common/decorators/auditar.decorator'; // ← NUEVO
import { Usuario } from './entities/usuario.entity';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto';
import { ResetearPasswordDto } from './dto/password.dto';
import { UsuarioActual } from '../../common/decorators/usuario-actual.decorator';
import type { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';

// Rutas: /api/usuarios  ->  solo el DUEÑO puede usarlas
@ApiTags('Usuarios')
@ApiBearerAuth()
@Roles(Rol.DUENO)
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Auditar({ accion: 'CREAR_USUARIO', entidad: Usuario }) // ← NUEVO
  @Post()
  crear(@Body() dto: CrearUsuarioDto) {
    return this.usuariosService.crear(dto);
  }

  @Get()
  listar() {
    return this.usuariosService.listar();
  }

  @Get(':id')
  buscar(@Param('id', ParseIntPipe) id: number) {
    return this.usuariosService.buscarPorId(id);
  }
  // PATCH /api/usuarios/5 -> editar nombre, email, rol o activar / desactivar
  @Auditar({ accion: 'EDITAR_USUARIO', entidad: Usuario })
  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarUsuarioDto,
    @UsuarioActual() quien: UsuarioJwt,
  ) {
    return this.usuariosService.actualizar(id, dto, quien.sub);
  }

  // POST /api/usuarios/5/password -> el dueño le pone una contraseña nueva
  @Auditar({ accion: 'RESETEAR_PASSWORD', entidad: Usuario })
  @Post(':id/password')
  @HttpCode(200)
  resetearPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResetearPasswordDto,
  ) {
    return this.usuariosService.resetearPassword(id, dto.password);
  }
}
