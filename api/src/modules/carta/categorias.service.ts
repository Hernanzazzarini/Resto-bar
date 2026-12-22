import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Categoria } from './entities/categoria.entity';
import { ActualizarCategoriaDto, CrearCategoriaDto } from './dto/categoria.dto';

@Injectable()
export class CategoriasService {
  constructor(
    @InjectRepository(Categoria)
    private readonly categoriasRepo: Repository<Categoria>,
  ) {}

  listar(): Promise<Categoria[]> {
    return this.categoriasRepo.find({ order: { orden: 'ASC', nombre: 'ASC' } });
  }

  async buscarPorId(id: number): Promise<Categoria> {
    const categoria = await this.categoriasRepo.findOne({ where: { id } });
    if (!categoria) throw new NotFoundException('Categoría no encontrada');
    return categoria;
  }

  async crear(dto: CrearCategoriaDto): Promise<Categoria> {
    await this.validarNombreLibre(dto.nombre);
    return this.categoriasRepo.save(
      this.categoriasRepo.create({ ...dto, nombre: dto.nombre.trim() }),
    );
  }

  async actualizar(
    id: number,
    dto: ActualizarCategoriaDto,
  ): Promise<Categoria> {
    const categoria = await this.buscarPorId(id);
    if (dto.nombre && dto.nombre.trim() !== categoria.nombre) {
      await this.validarNombreLibre(dto.nombre, id);
    }
    Object.assign(categoria, dto);
    return this.categoriasRepo.save(categoria);
  }

  private async validarNombreLibre(nombre: string, idActual?: number) {
    const existe = await this.categoriasRepo
      .createQueryBuilder('c')
      .where('LOWER(c.nombre) = LOWER(:nombre)', { nombre: nombre.trim() })
      .getOne();
    if (existe && existe.id !== idActual) {
      throw new ConflictException('Ya existe una categoría con ese nombre');
    }
  }
}
