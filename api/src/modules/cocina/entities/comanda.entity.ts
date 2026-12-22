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
  import { OrdenItem } from '../../ordenes/entities/orden-item.entity';
  import { Usuario } from '../../usuarios/entities/usuario.entity';
  
  export enum EstadoComanda {
    PENDIENTE = 'PENDIENTE', // recién llegó a la cocina
    EN_PREPARACION = 'EN_PREPARACION', // el cocinero tocó "Empezar"
    LISTA = 'LISTA', // el cocinero tocó "Listo": hay que llevarla
    ENTREGADA = 'ENTREGADA', // el mozo la llevó a la mesa
  }
  
  // Un "envío a cocina": las comidas que el mozo mandó juntas en un momento
  @Entity('comandas')
  export class Comanda {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ type: 'enum', enum: EstadoComanda, default: EstadoComanda.PENDIENTE })
    estado: EstadoComanda;
  
    @ManyToOne(() => Orden)
    @JoinColumn({ name: 'orden_id' })
    orden: Relation<Orden>;
  
    @Column({ name: 'orden_id' })
    ordenId: number;
  
    @OneToMany(() => OrdenItem, (item) => item.comanda)
    items: Relation<OrdenItem[]>;
  
    // Los horarios de cada paso: sirven para medir cuánto tarda la cocina
    @CreateDateColumn({ name: 'enviada_en', type: 'timestamptz' })
    enviadaEn: Date;
  
    @Column({ name: 'iniciada_en', type: 'timestamptz', nullable: true })
    iniciadaEn: Date | null;
  
    @Column({ name: 'lista_en', type: 'timestamptz', nullable: true })
    listaEn: Date | null;
  
    @Column({ name: 'entregada_en', type: 'timestamptz', nullable: true })
    entregadaEn: Date | null;
  
    // Quién la mandó y quién la marcó como lista
    @ManyToOne(() => Usuario, { eager: true })
    @JoinColumn({ name: 'enviada_por_id' })
    enviadaPor: Relation<Usuario>;
  
    @ManyToOne(() => Usuario, { eager: true, nullable: true })
    @JoinColumn({ name: 'lista_por_id' })
    listaPor: Relation<Usuario> | null;
  }