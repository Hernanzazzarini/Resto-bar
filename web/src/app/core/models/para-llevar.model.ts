import { EstadoComanda } from './comanda.model';
import { EstadoOrden } from './orden.model';
import { EstadoTicket } from './ticket.model';

// Un pedido de la lista (GET /api/para-llevar)
export interface PedidoParaLlevar {
  ordenId: number;
  cliente: string; // "García, Ana"
  telefono: string | null;
  horaRetiro: string;
  total: number;
  estadoOrden: EstadoOrden; // ABIERTA (falta cobrar) o CERRADA (cobrado)
  cocina: EstadoComanda | null; // null = no lleva cocina (solo bebidas)
  ticket: { id: number; numero: number; estado: EstadoTicket } | null;
}

// Lo que se manda para cargar un pedido nuevo (POST /api/para-llevar)
export interface NuevoPedido {
  nombre: string;
  apellido: string;
  telefono?: string;
  horaRetiro: string; // "2026-12-13T21:30:00-03:00"
  items: { productoId: number; cantidad: number; notas?: string }[];
}
