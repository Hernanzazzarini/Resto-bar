import { Rol } from '../enums/rol.enum';

// Datos que viajan dentro del token y que la API lee en cada request
export interface UsuarioJwt {
  sub: number; // id del usuario ("sub" = subject, nombre estándar en JWT)
  nombre: string;
  email: string;
  rol: Rol;
}