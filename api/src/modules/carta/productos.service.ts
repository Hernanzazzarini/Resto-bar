import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Producto } from './entities/producto.entity';
import { TipoCategoria } from './entities/categoria.entity';
import { CategoriasService } from './categorias.service';
import { borrarFoto, guardarFoto } from './fotos-productos';
import {
  ActualizarProductoDto,
  CrearProductoDto,
  FiltroProductosDto,
} from './dto/producto.dto';

@Injectable()
export class ProductosService {
  constructor(
    @InjectRepository(Producto)
    private readonly productosRepo: Repository<Producto>,
    private readonly categoriasService: CategoriasService,
  ) {}

  listar(filtro: FiltroProductosDto): Promise<Producto[]> {
    const where: FindOptionsWhere<Producto> = {};
    if (filtro.categoriaId !== undefined)
      where.categoriaId = filtro.categoriaId;
    if (filtro.disponible !== undefined) where.disponible = filtro.disponible;

    return this.productosRepo.find({
      where,
      relations: { categoria: true },
      order: { categoria: { orden: 'ASC' }, nombre: 'ASC' },
    });
  }

  async buscarPorId(id: number): Promise<Producto> {
    const producto = await this.productosRepo.findOne({
      where: { id },
      relations: { categoria: true },
    });
    if (!producto) throw new NotFoundException('Producto no encontrado');
    return producto;
  }

  async crear(dto: CrearProductoDto): Promise<Producto> {
    // Verifica que la categoría exista (si no, responde 404)
    const categoria = await this.categoriasService.buscarPorId(dto.categoriaId);

    const producto = this.productosRepo.create({
      ...dto,
      nombre: dto.nombre.trim(),
      // Si no lo indican: comidas van a cocina, bebidas no
      vaACocina: dto.vaACocina ?? categoria.tipo === TipoCategoria.COMIDA,
    });
    const guardado = await this.productosRepo.save(producto);
    return this.buscarPorId(guardado.id);
  }

  async actualizar(id: number, dto: ActualizarProductoDto): Promise<Producto> {
    const producto = await this.buscarPorId(id);
    if (dto.categoriaId !== undefined) {
      await this.categoriasService.buscarPorId(dto.categoriaId);
      producto.categoria = undefined as never; // que tome el categoriaId nuevo
    }
    Object.assign(producto, dto);
    await this.productosRepo.save(producto);
    return this.buscarPorId(id);
  }

  async cambiarDisponibilidad(
    id: number,
    disponible: boolean,
  ): Promise<Producto> {
    await this.buscarPorId(id);
    await this.productosRepo.update(id, { disponible });
    return this.buscarPorId(id);
  }
  // Sube o reemplaza la foto del producto. La foto anterior se borra del disco.
  async cambiarImagen(
    id: number,
    archivo?: Express.Multer.File,
  ): Promise<Producto> {
    const producto = await this.buscarPorId(id);
    const nueva = await guardarFoto(id, archivo);
    await this.productosRepo.update(id, { imagenUrl: nueva });
    await borrarFoto(producto.imagenUrl);
    return this.buscarPorId(id);
  }

  // Saca la foto del producto (y la borra del disco si se había subido acá)
  async quitarImagen(id: number): Promise<Producto> {
    const producto = await this.buscarPorId(id);
    await this.productosRepo.update(id, { imagenUrl: null });
    await borrarFoto(producto.imagenUrl);
    return this.buscarPorId(id);
  }
}
