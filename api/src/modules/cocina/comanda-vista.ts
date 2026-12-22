import { Comanda, EstadoComanda } from './entities/comanda.entity';
import { EstadoItem } from '../ordenes/entities/orden-item.entity';
import { TipoOrden } from '../ordenes/entities/orden.entity';

// Lo que la pantalla de cocina necesita de cada comanda, ya armado
export interface ComandaVista {
  id: number;
  estado: EstadoComanda;
  ordenId: number;
  tipo: TipoOrden;
  titulo: string; // "Mesa 7" o "Para llevar · García"
  mesaNumero: number | null;
  horaRetiro: Date | null; // solo para llevar: a qué hora pasa el cliente
  enviadaPor: string;
  enviadaEn: Date;
  iniciadaEn: Date | null;
  listaEn: Date | null;
  items: { cantidad: number; nombre: string; notas: string | null }[];
}

// Convierte la entidad (con orden, mesa e ítems cargados) en ComandaVista
export function aVista(comanda: Comanda): ComandaVista {
  const orden = comanda.orden;
  const titulo =
    orden.tipo === TipoOrden.PARA_LLEVAR
      ? `Para llevar · ${orden.clienteApellido ?? orden.clienteNombre ?? ''}`.trim()
      : `Mesa ${orden.mesa?.numero ?? '?'}`;

  return {
    id: comanda.id,
    estado: comanda.estado,
    ordenId: orden.id,
    tipo: orden.tipo,
    titulo,
    mesaNumero: orden.mesa?.numero ?? null,
    horaRetiro: orden.horaRetiro ?? null,
    enviadaPor: comanda.enviadaPor?.nombre ?? '',
    enviadaEn: comanda.enviadaEn,
    iniciadaEn: comanda.iniciadaEn,
    listaEn: comanda.listaEn,
    // Los ítems anulados no se muestran en la cocina
    items: (comanda.items ?? [])
      .filter((i) => i.estado === EstadoItem.ACTIVO)
      .sort((a, b) => a.id - b.id)
      .map((i) => ({ cantidad: i.cantidad, nombre: i.nombreProducto, notas: i.notas })),
  };
}