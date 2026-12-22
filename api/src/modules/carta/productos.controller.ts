import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { ProductosService } from './productos.service';
import {
  ActualizarProductoDto,
  CambiarDisponibilidadDto,
  CrearProductoDto,
  FiltroProductosDto,
} from './dto/producto.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol } from '../../common/enums/rol.enum';
import { Auditar } from '../../common/decorators/auditar.decorator';
import { Producto } from './entities/producto.entity';

@ApiTags('Carta - Productos')
@ApiBearerAuth()
@Controller('productos')
export class ProductosController {
  constructor(private readonly productosService: ProductosService) {}

  // GET /api/productos?categoriaId=1&disponible=true
  @Get()
  listar(@Query() filtro: FiltroProductosDto) {
    return this.productosService.listar(filtro);
  }

  @Get(':id')
  buscar(@Param('id', ParseIntPipe) id: number) {
    return this.productosService.buscarPorId(id);
  }

  @Roles(Rol.DUENO)
  @Auditar({ accion: 'CREAR_PRODUCTO', entidad: Producto })
  @Post()
  crear(@Body() dto: CrearProductoDto) {
    return this.productosService.crear(dto);
  }

  // Editar nombre, precio, categoría, etc.
  @Roles(Rol.DUENO)
  @Auditar({ accion: 'EDITAR_PRODUCTO', entidad: Producto })
  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarProductoDto,
  ) {
    return this.productosService.actualizar(id, dto);
  }

  // Botón rápido "se acabó" / "hay de nuevo": también lo puede usar el encargado
  @Roles(Rol.DUENO, Rol.ENCARGADO)
  @Auditar({ accion: 'CAMBIAR_DISPONIBILIDAD', entidad: Producto })
  @Patch(':id/disponible')
  cambiarDisponibilidad(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CambiarDisponibilidadDto,
  ) {
    return this.productosService.cambiarDisponibilidad(id, dto.disponible);
  }
  // POST /api/productos/5/imagen  (formulario con el archivo en el campo "imagen")
  // FileInterceptor recibe el archivo y lo deja en memoria; el servicio lo valida y lo guarda.
  // El límite de 10 MB corta archivos gigantes antes de leerlos; el servicio exige 3 MB.
  @Roles(Rol.DUENO)
  @Auditar({ accion: 'CAMBIAR_FOTO_PRODUCTO', entidad: Producto })
  @Post(':id/imagen')
  @UseInterceptors(
    FileInterceptor('imagen', { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { imagen: { type: 'string', format: 'binary' } },
    },
  })
  cambiarImagen(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() archivo?: Express.Multer.File,
  ) {
    return this.productosService.cambiarImagen(id, archivo);
  }

  // DELETE /api/productos/5/imagen -> el producto queda sin foto
  @Roles(Rol.DUENO)
  @Auditar({ accion: 'QUITAR_FOTO_PRODUCTO', entidad: Producto })
  @Delete(':id/imagen')
  quitarImagen(@Param('id', ParseIntPipe) id: number) {
    return this.productosService.quitarImagen(id);
  }
}
