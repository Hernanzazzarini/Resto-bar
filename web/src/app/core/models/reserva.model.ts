import { Mesa } from './mesa.model';
import { Orden } from './orden.model';

export type EstadoReserva = 'CONFIRMADA' | 'SENTADA' | 'CANCELADA' | 'NO_VINO';

// Una reserva (GET /api/reservas)
export interface Reserva {
  id: number;
  nombre: string;
  apellido: string;
  telefono: string | null;
  fechaHora: string;
  personas: number;
  estado: EstadoReserva;
  notas: string | null;
  mesa: Mesa;
  mesaId: number;
  ordenId: number | null; // la cuenta que se abrió al sentarlos
  creadaPor: { nombre: string } | null;
}

// Lo que se manda para crear o editar una reserva
export interface DatosReserva {
  nombre: string;
  apellido: string;
  telefono?: string;
  fechaHora: string; // "2026-12-13T21:30:00-03:00"
  personas: number;
  mesaId: number;
  notas?: string;
}

// Lo que devuelve "Sentar": la reserva y la cuenta que se abrió
export interface ReservaSentada {
  reserva: Reserva;
  orden: Orden;
}
