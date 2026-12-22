import { MedioPago } from './ticket.model';

// Un grupo sumado: { clave: 'EFECTIVO', cantidad: 3, total: 45000 }
export interface Grupo {
  clave: string;
  cantidad: number;
  total: number;
}

// Un ticket cobrado, como viene en el reporte del día
export interface TicketVendido {
  id: number;
  numero: number;
  pagadoEn: string;
  donde: string; // "Mesa 7" o "Para llevar · García"
  atendio: string;
  total: number;
  pagos: { medio: MedioPago; monto: number }[];
  cobradoPor: string;
}

// GET /api/reportes/ventas-diarias?fecha=2026-12-13
export interface VentasDelDia {
  fecha: string;
  cantidadTickets: number;
  total: number;
  descuentos: number;
  ticketPromedio: number;
  porMedio: Grupo[];
  porUsuario: Grupo[];
  anulados: number;
  tickets: TicketVendido[];
}

// GET /api/reportes/turnos/34 -> el arqueo de caja del turno
export interface Arqueo {
  totalCobrado: number;
  porMedio: Grupo[];
  caja: {
    montoInicial: number;
    efectivoCobrado: number;
    efectivoEsperado: number;
    efectivoDeclarado: number | null;
    diferencia: number | null;
  };
}
