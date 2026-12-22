import { SetMetadata } from '@nestjs/common';
import type { EntityTarget, ObjectLiteral } from 'typeorm';

export interface AuditarConfig {
  accion: string; // nombre de la acción, ej: 'ANULAR_ITEM'
  entidad: EntityTarget<ObjectLiteral>; // la entidad afectada, ej: OrdenItem
  idParam?: string; // qué parámetro de la URL tiene el id (por defecto 'id')
}

// Marca una ruta para que quede registrada en la auditoría.
// Uso: @Auditar({ accion: 'EDITAR_PRODUCTO', entidad: Producto })
export const AUDITAR_KEY = 'auditar';
export const Auditar = (config: AuditarConfig) =>
  SetMetadata(AUDITAR_KEY, config);
