// Un registro de auditoría (GET /api/auditoria).
// "antes" y "despues" son copias del registro afectado (producto, ticket, mesa...)
// tal como estaba antes y como quedó después de la acción.
export interface RegistroAuditoria {
  id: number;
  accion: string; // "ANULAR_ITEM", "EDITAR_PRODUCTO"...
  entidad: string; // "productos", "tickets"...
  entidadId: number | null;
  antes: Record<string, unknown> | null;
  despues: Record<string, unknown> | null;
  datos: { body?: Record<string, unknown>; params?: Record<string, string> } | null;
  usuarioId: number | null;
  usuarioNombre: string | null;
  turnoId: number | null;
  ruta: string; // "POST /api/ordenes/3/items/5/anular"
  creadoEn: string;
}

// Grupos para filtrar
export type GrupoAuditoria = 'caja' | 'pedidos' | 'carta' | 'mesas' | 'reservas' | 'usuarios';

export const NOMBRE_GRUPO: Record<GrupoAuditoria, string> = {
  caja: '💰 Caja y turnos',
  pedidos: '🧾 Anulaciones',
  carta: '🍔 Carta',
  mesas: '🪑 Mesas',
  reservas: '📅 Reservas',
  usuarios: '👤 Usuarios',
};

// Cada acción que registra la API: su nombre en pantalla y su grupo
export const ACCIONES: Record<string, { texto: string; grupo: GrupoAuditoria }> = {
  ABRIR_TURNO: { texto: 'Abrir turno', grupo: 'caja' },
  CERRAR_TURNO: { texto: 'Cerrar turno', grupo: 'caja' },
  EMITIR_TICKET: { texto: 'Emitir ticket', grupo: 'caja' },
  COBRAR_TICKET: { texto: 'Cobrar ticket', grupo: 'caja' },
  ANULAR_TICKET: { texto: 'Anular ticket', grupo: 'caja' },
  ANULAR_ITEM: { texto: 'Anular producto de un pedido', grupo: 'pedidos' },
  ANULAR_ORDEN: { texto: 'Anular pedido completo', grupo: 'pedidos' },
  CREAR_PRODUCTO: { texto: 'Crear producto', grupo: 'carta' },
  EDITAR_PRODUCTO: { texto: 'Editar producto', grupo: 'carta' },
  CAMBIAR_DISPONIBILIDAD: { texto: 'Agotado / disponible', grupo: 'carta' },
  CAMBIAR_FOTO_PRODUCTO: { texto: 'Cambiar foto', grupo: 'carta' },
  QUITAR_FOTO_PRODUCTO: { texto: 'Quitar foto', grupo: 'carta' },
  CREAR_CATEGORIA: { texto: 'Crear categoría', grupo: 'carta' },
  EDITAR_CATEGORIA: { texto: 'Editar categoría', grupo: 'carta' },
  CREAR_MESA: { texto: 'Crear mesa', grupo: 'mesas' },
  EDITAR_MESA: { texto: 'Editar mesa', grupo: 'mesas' },
  REGENERAR_QR: { texto: 'Generar QR nuevo', grupo: 'mesas' },
  CREAR_RESERVA: { texto: 'Cargar reserva', grupo: 'reservas' },
  EDITAR_RESERVA: { texto: 'Editar reserva', grupo: 'reservas' },
  CANCELAR_RESERVA: { texto: 'Cancelar reserva', grupo: 'reservas' },
  RESERVA_NO_VINO: { texto: 'Reserva: no vino', grupo: 'reservas' },
  CREAR_USUARIO: { texto: 'Crear usuario', grupo: 'usuarios' },
  EDITAR_USUARIO: { texto: 'Editar usuario', grupo: 'usuarios' },
  RESETEAR_PASSWORD: { texto: 'Contraseña nueva', grupo: 'usuarios' },
};
