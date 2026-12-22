import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Mesa } from '../../mesas/entities/mesa.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';

export enum EstadoReserva {
  CONFIRMADA = 'CONFIRMADA', // cargada, esperando al cliente
  SENTADA = 'SENTADA', // el cliente llegó y se abrió la mesa
  CANCELADA = 'CANCELADA', // el cliente avisó que no viene
  NO_VINO = 'NO_VINO', // no se presentó
}

// El cliente reserva por WhatsApp (fuera del sistema) y el encargado la carga acá
@Entity('reservas')
@Index(['fechaHora'])
export class Reserva {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 80 })
  nombre: string;

  @Column({ length: 80 })
  apellido: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  telefono: string | null;

  // Día y hora de la reserva
  @Column({ name: 'fecha_hora', type: 'timestamptz' })
  fechaHora: Date;

  @Column({ type: 'int' })
  personas: number;

  @Column({
    type: 'enum',
    enum: EstadoReserva,
    default: EstadoReserva.CONFIRMADA,
  })
  estado: EstadoReserva;

  // Ej: "Cumpleaños, traen torta"
  @Column({ type: 'varchar', length: 300, nullable: true })
  notas: string | null;

  @ManyToOne(() => Mesa, { eager: true })
  @JoinColumn({ name: 'mesa_id' })
  mesa: Relation<Mesa>;

  @Column({ name: 'mesa_id' })
  mesaId: number;

  // Cuando el cliente llega, se guarda la cuenta que se abrió
  @Column({ name: 'orden_id', type: 'int', nullable: true })
  ordenId: number | null;

  @ManyToOne(() => Usuario, { eager: true })
  @JoinColumn({ name: 'creada_por_id' })
  creadaPor: Relation<Usuario>;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;
}
