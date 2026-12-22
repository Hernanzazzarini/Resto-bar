import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum EstadoMesa {
  LIBRE = 'LIBRE',
  RESERVADA = 'RESERVADA',
  OCUPADA = 'OCUPADA',
}

export enum FormaMesa {
  CUADRADA = 'CUADRADA',
  REDONDA = 'REDONDA',
}

@Entity('mesas')
export class Mesa {
  @PrimaryGeneratedColumn()
  id: number;

  // El número que se ve en el croquis y en la mesa física
  @Column({ type: 'int', unique: true })
  numero: number;

  @Column({ type: 'int', default: 4 })
  capacidad: number;

  // Sector del local: "Salón", "Vereda", "Patio"...
  @Column({ length: 40, default: 'Salón' })
  zona: string;

  // Posición y tamaño en el croquis (en píxeles)
  @Column({ name: 'pos_x', type: 'int', default: 0 })
  posX: number;

  @Column({ name: 'pos_y', type: 'int', default: 0 })
  posY: number;

  @Column({ type: 'int', default: 100 })
  ancho: number;

  @Column({ type: 'int', default: 100 })
  alto: number;

  @Column({ type: 'enum', enum: FormaMesa, default: FormaMesa.CUADRADA })
  forma: FormaMesa;

  // Código aleatorio que va en la URL del QR (no es el número de mesa)
  @Column({ name: 'qr_token', length: 32, unique: true })
  qrToken: string;

  // Lo cambia SOLO el sistema (al reservar, abrir o cobrar la mesa)
  @Column({ type: 'enum', enum: EstadoMesa, default: EstadoMesa.LIBRE })
  estado: EstadoMesa;

  // Una mesa inactiva no aparece en el croquis ni su QR funciona
  @Column({ default: true })
  activa: boolean;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;
}
