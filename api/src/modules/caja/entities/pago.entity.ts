import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Ticket } from './ticket.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { decimalTransformer } from '../../../common/transformers/decimal.transformer';

export enum MedioPago {
  EFECTIVO = 'EFECTIVO',
  DEBITO = 'DEBITO',
  CREDITO = 'CREDITO',
  TRANSFERENCIA = 'TRANSFERENCIA',
  MERCADOPAGO = 'MERCADOPAGO',
}

// Un ticket puede tener varios pagos: parte en efectivo, parte con tarjeta...
@Entity('pagos')
export class Pago {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Ticket, (ticket) => ticket.pagos)
  @JoinColumn({ name: 'ticket_id' })
  ticket: Relation<Ticket>;

  @Column({ name: 'ticket_id' })
  ticketId: number;

  @Column({ type: 'enum', enum: MedioPago })
  medio: MedioPago;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  monto: number;

  // En qué turno entró la plata (para el arqueo)
  @Column({ name: 'turno_id' })
  turnoId: number;

  @ManyToOne(() => Usuario, { eager: true })
  @JoinColumn({ name: 'cobrado_por_id' })
  cobradoPor: Relation<Usuario>;

  @CreateDateColumn({ name: 'cobrado_en', type: 'timestamptz' })
  cobradoEn: Date;
}
