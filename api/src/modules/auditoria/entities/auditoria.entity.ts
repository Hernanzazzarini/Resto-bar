import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

// Registro de acciones delicadas: quién, cuándo, qué, y cómo estaba antes/después.
// Esta tabla solo crece: nada se edita ni se borra.
@Entity('auditoria')
@Index(['creadoEn'])
@Index(['accion'])
export class Auditoria {
  @PrimaryGeneratedColumn()
  id: number;

  // Ej: "ANULAR_ITEM", "EDITAR_PRODUCTO", "CERRAR_TURNO"
  @Column({ length: 50 })
  accion: string;

  // Sobre qué tabla: "producto", "orden_item", "turno"...
  @Column({ length: 50 })
  entidad: string;

  @Column({ name: 'entidad_id', type: 'int', nullable: true })
  entidadId: number | null;

  // Cómo estaba el registro ANTES de la acción
  @Column({ type: 'jsonb', nullable: true })
  antes: unknown;

  // Lo que devolvió la acción (cómo quedó DESPUÉS)
  @Column({ type: 'jsonb', nullable: true })
  despues: unknown;

  // Lo que se mandó en el pedido (sin contraseñas)
  @Column({ type: 'jsonb', nullable: true })
  datos: unknown;

  // Quién: se guarda el id y una COPIA del nombre
  @Column({ name: 'usuario_id', type: 'int', nullable: true })
  usuarioId: number | null;

  @Column({
    name: 'usuario_nombre',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  usuarioNombre: string | null;

  @Column({ name: 'turno_id', type: 'int', nullable: true })
  turnoId: number | null;

  // Ej: "POST /api/ordenes/3/items/5/anular"
  @Column({ length: 200 })
  ruta: string;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;
}
