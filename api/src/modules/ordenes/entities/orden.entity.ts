import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
  } from 'typeorm';
  import type { Relation } from 'typeorm';
  import { Mesa } from '../../mesas/entities/mesa.entity';
  import { Turno } from '../../turnos/entities/turno.entity';
  import { Usuario } from '../../usuarios/entities/usuario.entity';
  import { OrdenItem } from './orden-item.entity';
  import { decimalTransformer } from '../../../common/transformers/decimal.transformer';
  
  export enum TipoOrden {
    MESA = 'MESA',
    PARA_LLEVAR = 'PARA_LLEVAR', // lo usamos en la Fase 5
  }
  
  export enum EstadoOrden {
    ABIERTA = 'ABIERTA', // la mesa está consumiendo
    CERRADA = 'CERRADA', // se cobró
    ANULADA = 'ANULADA', // se abrió por error
  }
  
  // La base NO permite dos órdenes ABIERTAS en la misma mesa
  @Index('UQ_una_orden_abierta_por_mesa', ['mesa'], {
    unique: true,
    where: `"estado" = 'ABIERTA' AND "mesa_id" IS NOT NULL`,
  })
  @Entity('ordenes')
  export class Orden {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ type: 'enum', enum: TipoOrden, default: TipoOrden.MESA })
    tipo: TipoOrden;
  
    @Column({ type: 'enum', enum: EstadoOrden, default: EstadoOrden.ABIERTA })
    estado: EstadoOrden;
  
    @Column({ type: 'int', default: 1 })
    comensales: number;
  
    // Suma de los ítems ACTIVOS. Se recalcula en cada cambio.
    @Column({
      type: 'numeric',
      precision: 12,
      scale: 2,
      default: 0,
      transformer: decimalTransformer,
    })
    total: number;
  
    // Datos del cliente: solo para pedidos para llevar (Fase 5)
    @Column({ name: 'cliente_nombre', type: 'varchar', length: 80, nullable: true })
    clienteNombre: string | null;
  
    @Column({ name: 'cliente_apellido', type: 'varchar', length: 80, nullable: true })
    clienteApellido: string | null;
  
    @Column({ name: 'cliente_telefono', type: 'varchar', length: 30, nullable: true })
    clienteTelefono: string | null;
  
    @Column({ name: 'hora_retiro', type: 'timestamptz', nullable: true })
    horaRetiro: Date | null;
  
    @CreateDateColumn({ name: 'abierta_en', type: 'timestamptz' })
    abiertaEn: Date;
  
    @Column({ name: 'cerrada_en', type: 'timestamptz', nullable: true })
    cerradaEn: Date | null;
  
    // Mesa (vacía si es para llevar)
    @ManyToOne(() => Mesa, { nullable: true })
    @JoinColumn({ name: 'mesa_id' })
    mesa: Relation<Mesa> | null;
  
    // En qué turno se abrió (para los reportes y el arqueo)
    @ManyToOne(() => Turno)
    @JoinColumn({ name: 'turno_id' })
    turno: Relation<Turno>;
  
    // Quién la abrió
    @ManyToOne(() => Usuario)
    @JoinColumn({ name: 'abierta_por_id' })
    abiertaPor: Relation<Usuario>;
  
    @OneToMany(() => OrdenItem, (item) => item.orden)
    items: Relation<OrdenItem[]>;
  }