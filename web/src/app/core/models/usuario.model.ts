// Los mismos roles que usa la API (common/enums/rol.enum.ts)
export type Rol = 'DUENO' | 'ENCARGADO' | 'MOZO' | 'COCINA';

// Datos del usuario logueado (lo que devuelve POST /api/auth/login)
export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
}

export interface LoginRespuesta {
  accessToken: string;
  usuario: Usuario;
}

// Cómo se muestra cada rol en pantalla
export const NOMBRE_ROL: Record<Rol, string> = {
  DUENO: 'Dueño',
  ENCARGADO: 'Encargado',
  MOZO: 'Mozo',
  COCINA: 'Cocina',
};

// Qué puede hacer cada rol (se muestra al crear o editar un usuario)
export const DESCRIPCION_ROL: Record<Rol, string> = {
  DUENO: 'Todo: carta, precios, mesas, usuarios, caja y auditoría.',
  ENCARGADO: 'Salón, reservas, para llevar, cocina, caja y marcar productos agotados.',
  MOZO: 'Salón: abrir mesas, tomar pedidos y enviarlos a cocina.',
  COCINA: 'Solo la pantalla de cocina, para preparar las comandas.',
};

// Un usuario visto desde la pantalla "Usuarios" (GET /api/usuarios)
export interface UsuarioAdmin extends Usuario {
  activo: boolean;
  creadoEn: string;
}

// Lo que se manda para crear un usuario (al editar, todo es opcional y sin contraseña)
export interface DatosUsuario {
  nombre: string;
  email: string;
  rol: Rol;
  password: string;
}
