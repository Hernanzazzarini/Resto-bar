import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Orden } from './orden.entity';
import { Producto } from '../../carta/entities/producto.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { decimalTransformer } from '../../../common/transformers/decimal.transformer';
import { Comanda } from '../../cocina/entities/comanda.entity';

export enum EstadoItem {
  ACTIVO = 'ACTIVO',
  ANULADO = 'ANULADO', // nunca se borra: queda registrado con motivo
}

// Cada renglón de lo que consumió la mesa
@Entity('orden_items')
export class OrdenItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Orden, (orden) => orden.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orden_id' })
  orden: Relation<Orden>;

  @Column({ name: 'orden_id' })
  ordenId: number;

  @ManyToOne(() => Producto)
  @JoinColumn({ name: 'producto_id' })
  producto: Relation<Producto>;

  @Column({ name: 'producto_id' })
  productoId: number;

  // COPIA del nombre y del precio al momento de cargarlo.
  // Si mañana cambia el precio en la carta, esta cuenta no cambia.
  @Column({ name: 'nombre_producto', length: 120 })
  nombreProducto: string;

  @Column({
    name: 'precio_unitario',
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  precioUnitario: number;

  @Column({ type: 'int' })
  cantidad: number;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  subtotal: number;

  // Ej: "sin cebolla", "bien cocida"
  @Column({ type: 'varchar', length: 200, nullable: true })
  notas: string | null;

  @Column({ type: 'enum', enum: EstadoItem, default: EstadoItem.ACTIVO })
  estado: EstadoItem;

  @Column({
    name: 'motivo_anulacion',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  motivoAnulacion: string | null;

  // Quién lo cargó y, si se anuló, quién lo anuló
  @ManyToOne(() => Usuario, { eager: true })
  @JoinColumn({ name: 'cargado_por_id' })
  cargadoPor: Relation<Usuario>;

  @ManyToOne(() => Usuario, { eager: true, nullable: true })
  @JoinColumn({ name: 'anulado_por_id' })
  anuladoPor: Relation<Usuario> | null;

  // En qué envío a cocina salió. Vacío = todavía no se envió (o es bebida)
  @ManyToOne(() => Comanda, (comanda) => comanda.items, { nullable: true })
  @JoinColumn({ name: 'comanda_id' })
  comanda: Relation<Comanda> | null;

  @Column({ name: 'comanda_id', type: 'int', nullable: true })
  comandaId: number | null;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;
}
