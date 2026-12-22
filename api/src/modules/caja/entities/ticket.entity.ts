import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Orden } from '../../ordenes/entities/orden.entity';
import { Turno } from '../../turnos/entities/turno.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { Pago } from './pago.entity';
import { decimalTransformer } from '../../../common/transformers/decimal.transformer';

export enum EstadoTicket {
  PENDIENTE = 'PENDIENTE', // emitido, esperando el pago
  PAGADO = 'PAGADO', // cobrado completo: la mesa ya se liberó
  ANULADO = 'ANULADO', // no cuenta en las ventas
}

// Copia "congelada" de todo lo que se imprime en el ticket
export interface DetalleTicket {
  local: { nombre: string; direccion: string | null; cuit: string | null };
  tipo: string; // MESA o PARA_LLEVAR
  mesa: number | null;
  cliente: string | null;
  comensales: number;
  atendio: string; // quién abrió la mesa
  encargado: string; // quién abrió el turno
  items: {
    cantidad: number;
    nombre: string;
    precioUnitario: number;
    subtotal: number;
  }[];
}

@Entity('tickets')
export class Ticket {
  @PrimaryGeneratedColumn()
  id: number;

  // Número correlativo que se imprime: 1, 2, 3... sin saltos
  @Column({ type: 'int', unique: true })
  numero: number;

  @Column({ type: 'enum', enum: EstadoTicket, default: EstadoTicket.PENDIENTE })
  estado: EstadoTicket;

  @ManyToOne(() => Orden)
  @JoinColumn({ name: 'orden_id' })
  orden: Relation<Orden>;

  @Column({ name: 'orden_id' })
  ordenId: number;

  @ManyToOne(() => Turno)
  @JoinColumn({ name: 'turno_id' })
  turno: Relation<Turno>;

  @Column({ name: 'turno_id' })
  turnoId: number;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  subtotal: number;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  descuento: number;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  total: number;

  @Column({ type: 'jsonb' })
  detalle: DetalleTicket;

  @CreateDateColumn({ name: 'emitido_en', type: 'timestamptz' })
  emitidoEn: Date;

  @ManyToOne(() => Usuario, { eager: true })
  @JoinColumn({ name: 'emitido_por_id' })
  emitidoPor: Relation<Usuario>;

  @Column({ name: 'pagado_en', type: 'timestamptz', nullable: true })
  pagadoEn: Date | null;

  @Column({
    name: 'motivo_anulacion',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  motivoAnulacion: string | null;

  @OneToMany(() => Pago, (pago) => pago.ticket)
  pagos: Relation<Pago[]>;
}
