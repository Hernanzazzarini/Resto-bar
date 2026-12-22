import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
  } from 'typeorm';
  import { Rol } from '../../../common/enums/rol.enum';
  
  // Cada clase con @Entity es una tabla. Cada @Column es una columna.
  @Entity('usuarios')
  export class Usuario {
    @PrimaryGeneratedColumn()
    id: number;
  
    @Column({ length: 100 })
    nombre: string;
  
    @Column({ length: 150, unique: true })
    email: string;
  
    // select: false -> nunca se devuelve en las consultas normales.
    // Solo se pide explícitamente al hacer login.
    @Column({ name: 'password_hash', select: false })
    passwordHash: string;
  
    @Column({ type: 'enum', enum: Rol, default: Rol.MOZO })
    rol: Rol;
  
    // En vez de borrar usuarios, se desactivan (así no se pierde el historial)
    @Column({ default: true })
    activo: boolean;
  
    @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
    creadoEn: Date;
  
    @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
    actualizadoEn: Date;
  }