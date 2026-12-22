import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
  } from 'typeorm';
  import type { Relation } from 'typeorm';
  import { Categoria } from './categoria.entity';
  import { decimalTransformer } from '../../../common/transformers/decimal.transformer';
  
  @Entity('productos')
  export class Producto {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ length: 120 })
    nombre: string;
  
    @Column({ type: 'text', nullable: true })
    descripcion: string | null;
  
    @Column({ type: 'numeric', precision: 12, scale: 2, transformer: decimalTransformer })
    precio: number;
  
    @Column({ name: 'imagen_url', type: 'varchar', length: 500, nullable: true })
    imagenUrl: string | null;
  
    // false = "se acabó por hoy": no se puede cargar en una mesa y no aparece en la carta QR
    @Column({ default: true })
    disponible: boolean;
  
    // true = cuando se envía a cocina, aparece en la pantalla de cocina.
    // Las bebidas normalmente van en false.
    @Column({ name: 'va_a_cocina', default: true })
    vaACocina: boolean;
  
    // Columna con el id de la categoría (útil para filtrar sin traer la relación)
    @Column({ name: 'categoria_id' })
    categoriaId: number;
  
    // Muchos productos pertenecen a una categoría
    @ManyToOne(() => Categoria, (categoria) => categoria.productos, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'categoria_id' })
    categoria: Relation<Categoria>;
  
    @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
    creadoEn: Date;
  
    @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
    actualizadoEn: Date;
  }