import { Mesa } from './mesa.model';

export type EstadoOrden = 'ABIERTA' | 'CERRADA' | 'ANULADA';

export interface ItemOrden {
  id: number;
  productoId: number;
  nombreProducto: string;
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
  notas: string | null;
  estado: 'ACTIVO' | 'ANULADO';
  comandaId: number | null; // null = todavía no se mandó a cocina
  cargadoPor: { nombre: string } | null;
  creadoEn: string;
}

// La "cuenta" de una mesa (GET /api/ordenes/...)
export interface Orden {
  id: number;
  tipo: 'MESA' | 'PARA_LLEVAR';
  estado: EstadoOrden;
  comensales: number;
  total: number;
  abiertaEn: string;
  mesa: Mesa | null;
  abiertaPor: { nombre: string } | null;
  // Solo en pedidos para llevar
  clienteNombre?: string | null;
  clienteApellido?: string | null;
  clienteTelefono?: string | null;
  horaRetiro?: string | null;
  items?: ItemOrden[]; // viene en el detalle, no en la lista de abiertas
}
