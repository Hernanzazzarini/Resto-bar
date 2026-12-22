import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
  } from 'typeorm';
  import { Usuario } from '../../usuarios/entities/usuario.entity';
  import { decimalTransformer } from '../../../common/transformers/decimal.transformer';
  
  export enum EstadoTurno {
    ABIERTO = 'ABIERTO',
    CERRADO = 'CERRADO',
  }
  
  // Índice único "parcial": la base de datos NO permite dos turnos ABIERTOS a la vez.
  @Index('UQ_un_solo_turno_abierto', ['estado'], {
    unique: true,
    where: `"estado" = 'ABIERTO'`,
  })
  @Entity('turnos')
  export class Turno {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ type: 'enum', enum: EstadoTurno, default: EstadoTurno.ABIERTO })
    estado: EstadoTurno;
  
    // Efectivo que había en la caja al empezar
    @Column({
      name: 'monto_inicial',
      type: 'numeric',
      precision: 12,
      scale: 2,
      transformer: decimalTransformer,
    })
    montoInicial: number;
  
    // Al cerrar: lo que el sistema calcula que debería haber
    @Column({
      name: 'efectivo_esperado',
      type: 'numeric',
      precision: 12,
      scale: 2,
      nullable: true,
      transformer: decimalTransformer,
    })
    efectivoEsperado: number | null;
  
    // Al cerrar: lo que el encargado contó en la caja
    @Column({
      name: 'efectivo_declarado',
      type: 'numeric',
      precision: 12,
      scale: 2,
      nullable: true,
      transformer: decimalTransformer,
    })
    efectivoDeclarado: number | null;
  
    // declarado - esperado (negativo = falta plata, positivo = sobra)
    @Column({
      type: 'numeric',
      precision: 12,
      scale: 2,
      nullable: true,
      transformer: decimalTransformer,
    })
    diferencia: number | null;
  
    @Column({ type: 'text', nullable: true })
    observaciones: string | null;
  
    @CreateDateColumn({ name: 'abierto_en', type: 'timestamptz' })
    abiertoEn: Date;
  
    @Column({ name: 'cerrado_en', type: 'timestamptz', nullable: true })
    cerradoEn: Date | null;
  
    // Quién abrió y quién cerró (relación con la tabla usuarios)
    @ManyToOne(() => Usuario, { eager: true })
    @JoinColumn({ name: 'abierto_por_id' })
    abiertoPor: Usuario;
  
    @ManyToOne(() => Usuario, { eager: true, nullable: true })
    @JoinColumn({ name: 'cerrado_por_id' })
    cerradoPor: Usuario | null;
  }