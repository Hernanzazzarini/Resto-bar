// Nombres de los eventos y de las "salas" en un solo lugar,
// así el backend y Angular usan exactamente los mismos textos.

export const SALAS = {
  SALON: 'salon', // pantallas del salón (dueño, encargado, mozos)
  COCINA: 'cocina', // pantalla de cocina
} as const;

export const EVENTOS = {
  MESA_ESTADO: 'mesa:estado', // una mesa cambió de color
  ORDEN_ACTUALIZADA: 'orden:actualizada', // se cargó / modificó / anuló algo
  TURNO_CAMBIO: 'turno:cambio', // se abrió o cerró el turno
  COMANDA_NUEVA: 'cocina:comanda-nueva', // llegó un pedido a la cocina
  COMANDA_ESTADO: 'cocina:comanda-estado', // una comanda cambió de columna
  COMANDA_LISTA: 'cocina:comanda-lista', // aviso al salón: "Mesa 7, pedido listo"
} as const;
