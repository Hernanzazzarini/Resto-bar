export type MedioPago = 'EFECTIVO' | 'DEBITO' | 'CREDITO' | 'TRANSFERENCIA' | 'MERCADOPAGO';
export type EstadoTicket = 'PENDIENTE' | 'PAGADO' | 'ANULADO';

// Cómo se muestra cada medio de pago (en el mismo orden que en el selector)
export const NOMBRE_MEDIO: Record<MedioPago, string> = {
  EFECTIVO: 'Efectivo',
  DEBITO: 'Débito',
  CREDITO: 'Crédito',
  TRANSFERENCIA: 'Transferencia',
  MERCADOPAGO: 'Mercado Pago',
};

export interface Pago {
  id: number;
  medio: MedioPago;
  monto: number;
  cobradoEn: string;
}

// Un ticket (GET /api/tickets/5 o /api/ordenes/7/ticket)
export interface Ticket {
  id: number;
  numero: number;
  estado: EstadoTicket;
  ordenId: number;
  subtotal: number;
  descuento: number;
  total: number;
  pagado: number; // lo que ya se cobró
  restante: number; // lo que falta cobrar
  emitidoEn: string;
  pagadoEn: string | null;
  pagos: Pago[];
}

// "3" -> "0001-00000003" (igual que en el ticket impreso)
export function numeroTicket(numero: number): string {
  return `0001-${String(numero).padStart(8, '0')}`;
}
