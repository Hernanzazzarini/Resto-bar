export type EstadoComanda = 'PENDIENTE' | 'EN_PREPARACION' | 'LISTA' | 'ENTREGADA';

// Un pedido enviado a cocina (la "ComandaVista" de la API)
export interface Comanda {
  id: number;
  estado: EstadoComanda;
  ordenId: number;
  tipo: 'MESA' | 'PARA_LLEVAR';
  titulo: string; // "Mesa 7" o "Para llevar · García"
  mesaNumero: number | null;
  horaRetiro: string | null; // solo para llevar: a qué hora pasa el cliente
  enviadaPor: string;
  enviadaEn: string;
  iniciadaEn: string | null;
  listaEn: string | null;
  items: { cantidad: number; nombre: string; notas: string | null }[];
}