import { SetMetadata } from '@nestjs/common';
import { Rol } from '../enums/rol.enum';

// Indica qué roles pueden usar una ruta.
// Uso: @Roles(Rol.DUENO, Rol.ENCARGADO)
export const ROLES_KEY = 'roles';
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);