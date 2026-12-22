import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CategoriasService } from './categorias.service';
import { ActualizarCategoriaDto, CrearCategoriaDto } from './dto/categoria.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol } from '../../common/enums/rol.enum';
import { Auditar } from '../../common/decorators/auditar.decorator';
import { Categoria } from './entities/categoria.entity';

@ApiTags('Carta - Categorías')
@ApiBearerAuth()
@Controller('categorias')
export class CategoriasController {
  constructor(private readonly categoriasService: CategoriasService) {}

  // Cualquier usuario logueado puede verlas
  @Get()
  listar() {
    return this.categoriasService.listar();
  }

  // Solo el dueño arma la carta
  @Roles(Rol.DUENO)
  @Auditar({ accion: 'CREAR_CATEGORIA', entidad: Categoria })
  @Post()
  crear(@Body() dto: CrearCategoriaDto) {
    return this.categoriasService.crear(dto);
  }

  // Para "borrar" una categoría: mandar { "activa": false }
  @Roles(Rol.DUENO)
  @Auditar({ accion: 'EDITAR_CATEGORIA', entidad: Categoria })
  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarCategoriaDto,
  ) {
    return this.categoriasService.actualizar(id, dto);
  }
}
