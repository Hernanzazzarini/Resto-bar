import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Producto } from './producto.entity';

export enum TipoCategoria {
  COMIDA = 'COMIDA',
  BEBIDA = 'BEBIDA',
}

// Agrupa los productos de la carta: "Hamburguesas", "Cervezas", "Postres"...
@Entity('categorias')
export class Categoria {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 80, unique: true })
  nombre: string;

  @Column({ type: 'enum', enum: TipoCategoria })
  tipo: TipoCategoria;

  // Posición en la carta: 1 se muestra primero, 2 después...
  @Column({ type: 'int', default: 0 })
  orden: number;

  // Una categoría inactiva no aparece en la carta (no se borra)
  @Column({ default: true })
  activa: boolean;

  // Una categoría tiene muchos productos
  @OneToMany(() => Producto, (producto) => producto.categoria)
  productos: Producto[];
}