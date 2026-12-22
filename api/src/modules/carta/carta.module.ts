import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria } from './entities/categoria.entity';
import { Producto } from './entities/producto.entity';
import { CategoriasService } from './categorias.service';
import { ProductosService } from './productos.service';
import { CategoriasController } from './categorias.controller';
import { ProductosController } from './productos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Categoria, Producto])],
  controllers: [CategoriasController, ProductosController],
  providers: [CategoriasService, ProductosService],
  exports: [CategoriasService, ProductosService], // los usan las mesas y las órdenes
})
export class CartaModule {}
