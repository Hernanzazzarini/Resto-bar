export type EstadoMesa = 'LIBRE' | 'RESERVADA' | 'OCUPADA';
export type FormaMesa = 'CUADRADA' | 'REDONDA';

// Una mesa del croquis (lo que devuelve GET /api/mesas)
export interface Mesa {
  id: number;
  numero: number;
  capacidad: number;
  zona: string;
  posX: number;
  posY: number;
  ancho: number;
  alto: number;
  forma: FormaMesa;
  estado: EstadoMesa;
}

// Lo que manda la API en tiempo real cuando una mesa cambia de estado
export interface MesaEstadoEvento {
  mesaId: number;
  numero: number;
  estado: EstadoMesa;
}

// Lo que se manda para crear o editar una mesa (Mesas y QR)
export interface DatosMesa {
  numero: number;
  capacidad: number;
  zona: string;
  forma: FormaMesa;
  ancho: number;
  alto: number;
  posX?: number;
  posY?: number;
}

// La posición de una mesa en el croquis
export interface PosicionMesa {
  id: number;
  posX: number;
  posY: number;
}