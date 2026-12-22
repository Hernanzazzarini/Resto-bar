import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiProduces, ApiTags } from '@nestjs/swagger';
import { MesasService } from './mesas.service';
import {
  ActualizarMesaDto,
  CrearMesaDto,
  GuardarPosicionesDto,
} from './dto/mesa.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { Rol } from '../../common/enums/rol.enum';
import { Auditar } from '../../common/decorators/auditar.decorator';
import { Mesa } from './entities/mesa.entity';

@ApiTags('Mesas')
@ApiBearerAuth()
@Controller('mesas')
export class MesasController {
  constructor(private readonly mesasService: MesasService) {}

  // GET /api/mesas -> lo usa el croquis
  @Get()
  listar() {
    return this.mesasService.listar();
  }

  // OJO: esta ruta va ANTES de ':id' para que "posiciones" no se lea como un id
  @Roles(Rol.DUENO)
  @Patch('posiciones')
  guardarPosiciones(@Body() dto: GuardarPosicionesDto) {
    return this.mesasService.guardarPosiciones(dto.posiciones);
  }

  @Get(':id')
  buscar(@Param('id', ParseIntPipe) id: number) {
    return this.mesasService.buscarPorId(id);
  }

  @Roles(Rol.DUENO)
  @Auditar({ accion: 'CREAR_MESA', entidad: Mesa })
  @Post()
  crear(@Body() dto: CrearMesaDto) {
    return this.mesasService.crear(dto);
  }

  // Editar número, capacidad, zona, forma, posición. Para "borrar": { "activa": false }
  @Roles(Rol.DUENO)
  @Auditar({ accion: 'EDITAR_MESA', entidad: Mesa })
  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarMesaDto,
  ) {
    return this.mesasService.actualizar(id, dto);
  }

  // GET /api/mesas/1/qr -> imagen PNG del QR
  @Roles(Rol.DUENO)
  @Get(':id/qr')
  @Header('Content-Type', 'image/png')
  @ApiProduces('image/png')
  async qr(@Param('id', ParseIntPipe) id: number) {
    return new StreamableFile(await this.mesasService.generarImagenQr(id));
  }

  // Devuelve también la URL, útil para probar sin escanear
  @Roles(Rol.DUENO)
  @Get(':id/qr-url')
  async qrUrl(@Param('id', ParseIntPipe) id: number) {
    const mesa = await this.mesasService.buscarPorId(id);
    return { mesa: mesa.numero, url: this.mesasService.urlCarta(mesa) };
  }

  @Roles(Rol.DUENO)
  @Auditar({ accion: 'REGENERAR_QR', entidad: Mesa })
  @Post(':id/regenerar-qr')
  regenerarQr(@Param('id', ParseIntPipe) id: number) {
    return this.mesasService.regenerarQr(id);
  }
}
