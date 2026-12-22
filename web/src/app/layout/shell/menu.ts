import { Rol } from '../../core/models/usuario.model';

export interface ItemMenu {
  ruta: string;
  texto: string;
  roles: Rol[]; // quién ve este botón en el menú
}

// Las secciones del sistema y qué roles pueden entrar (igual que en la API)
export const MENU: ItemMenu[] = [
  { ruta: '/salon', texto: 'Salón', roles: ['DUENO', 'ENCARGADO', 'MOZO'] },
  { ruta: '/reservas', texto: 'Reservas', roles: ['DUENO', 'ENCARGADO'] },
  { ruta: '/para-llevar', texto: 'Para llevar', roles: ['DUENO', 'ENCARGADO'] },
  { ruta: '/cocina', texto: 'Cocina', roles: ['DUENO', 'ENCARGADO', 'COCINA'] },
  { ruta: '/caja', texto: 'Caja y ventas', roles: ['DUENO', 'ENCARGADO'] },
  { ruta: '/carta', texto: 'Carta y precios', roles: ['DUENO', 'ENCARGADO'] },
  { ruta: '/mesas', texto: 'Mesas y QR', roles: ['DUENO'] },
  { ruta: '/usuarios', texto: 'Usuarios', roles: ['DUENO'] },
  { ruta: '/auditoria', texto: 'Auditoría', roles: ['DUENO'] },
];
