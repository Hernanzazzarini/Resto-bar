import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MesasService } from '../mesas/mesas.service';
import { Categoria } from '../carta/entities/categoria.entity';

@Injectable()
export class PublicoService {
  constructor(
    private readonly mesasService: MesasService,
    @InjectRepository(Categoria)
    private readonly categoriasRepo: Repository<Categoria>,
    private readonly config: ConfigService,
  ) {}

  // Lo que ve el cliente al escanear el QR: solo consulta, sin pedidos
  async cartaParaMesa(qrToken: string) {
    const mesa = await this.mesasService.buscarPorQrToken(qrToken);

    // Categorías activas con sus productos disponibles, en orden
    const categorias = await this.categoriasRepo
      .createQueryBuilder('c')
      .innerJoinAndSelect('c.productos', 'p', 'p.disponible = true')
      .where('c.activa = true')
      .orderBy('c.orden', 'ASC')
      .addOrderBy('p.nombre', 'ASC')
      .getMany();

    return {
      // El nombre del local (del .env), para mostrarlo arriba de la carta
      local: { nombre: this.config.get<string>('LOCAL_NOMBRE') ?? 'Resto Bar' },
      mesa: { numero: mesa.numero },
      // Solo los datos que el cliente necesita (sin ids internos de más)
      categorias: categorias.map((c) => ({
        nombre: c.nombre,
        tipo: c.tipo,
        productos: c.productos.map((p) => ({
          nombre: p.nombre,
          descripcion: p.descripcion,
          precio: p.precio,
          imagenUrl: p.imagenUrl,
        })),
      })),
    };
  }
}
