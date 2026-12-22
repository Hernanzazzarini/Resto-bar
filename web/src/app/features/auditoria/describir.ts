import { ACCIONES, GrupoAuditoria, RegistroAuditoria } from '../../core/models/auditoria.model';
import { NOMBRE_ROL, Rol } from '../../core/models/usuario.model';
import { numeroTicket } from '../../core/models/ticket.model';

// Ayudantes para mostrar un registro de auditoría en palabras.
// Los datos de "antes" y "despues" son objetos sin tipo fijo (cada acción guarda algo distinto),
// así que se leen con cuidado: si un dato no está, se muestra algo genérico.

type Datos = Record<string, unknown>;

const formatoPlata = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
export const plata = (n: unknown) =>
  typeof n === 'number' ? `${n < 0 ? '− ' : ''}$ ${formatoPlata.format(Math.abs(n))}` : '—';

// Lee un valor de un objeto sin romperse si es null: dato(obj, 'mesa', 'numero')
function dato(obj: unknown, ...camino: string[]): unknown {
  let actual = obj;
  for (const clave of camino) {
    if (actual === null || typeof actual !== 'object') return undefined;
    actual = (actual as Datos)[clave];
  }
  return actual;
}

const texto = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');

// El objeto "después" (o "antes", si no hay después)
const registro = (r: RegistroAuditoria): Datos => r.despues ?? r.antes ?? {};

// "mesa 4" o "para llevar (García)"
function dondeEs(orden: unknown): string {
  const mesa = dato(orden, 'mesa', 'numero') ?? dato(orden, 'detalle', 'mesa');
  if (typeof mesa === 'number') return `mesa ${mesa}`;
  const cliente = texto(dato(orden, 'clienteApellido')) || texto(dato(orden, 'detalle', 'cliente'));
  return cliente ? `para llevar (${cliente})` : 'para llevar';
}

// ---------- Grupo y nombre de la acción ----------

export const grupoDe = (r: RegistroAuditoria): GrupoAuditoria | null =>
  ACCIONES[r.accion]?.grupo ?? null;

export const nombreAccion = (accion: string) => ACCIONES[accion]?.texto ?? accion;

// ---------- La frase principal ----------

export function describir(r: RegistroAuditoria): string {
  const d = registro(r);
  const nombre = `«${texto(d['nombre'])}»`;
  const body = r.datos?.body ?? {};

  switch (r.accion) {
    case 'ABRIR_TURNO':
      return `Abrió el turno ${r.entidadId} con ${plata(d['montoInicial'])} en la caja`;
    case 'CERRAR_TURNO': {
      const dif = d['diferencia'];
      const caja =
        typeof dif !== 'number'
          ? ''
          : dif === 0
            ? ' · caja justa'
            : dif < 0
              ? ` · faltaron ${plata(-dif)}`
              : ` · sobraron ${plata(dif)}`;
      return `Cerró el turno ${r.entidadId}${caja}`;
    }
    case 'EMITIR_TICKET':
      return `Emitió el ticket ${numeroTicket(Number(d['numero']))} de ${dondeEs(d)} por ${plata(d['total'])}`;
    case 'COBRAR_TICKET':
      return d['estado'] === 'PAGADO'
        ? `Cobró el ticket ${numeroTicket(Number(d['numero']))} (${plata(d['total'])})`
        : `Registró un pago parcial en el ticket ${numeroTicket(Number(d['numero']))}`;
    case 'ANULAR_TICKET':
      return `Anuló el ticket ${numeroTicket(Number(d['numero']))} de ${plata(d['total'])}`;
    case 'ANULAR_ITEM': {
      const item = r.antes ?? {};
      return `Anuló ${texto(item['cantidad'])} × ${texto(item['nombreProducto'])} · ${dondeEs(r.despues)}`;
    }
    case 'ANULAR_ORDEN':
      return `Anuló el pedido completo de ${dondeEs(d)}`;
    case 'CREAR_PRODUCTO':
      return `Creó el producto ${nombre} a ${plata(d['precio'])}`;
    case 'EDITAR_PRODUCTO':
      return `Editó el producto ${nombre}`;
    case 'CAMBIAR_DISPONIBILIDAD':
      return d['disponible'] ? `Marcó ${nombre} como disponible` : `Marcó ${nombre} como agotado`;
    case 'CAMBIAR_FOTO_PRODUCTO':
      return `Cambió la foto de ${nombre}`;
    case 'QUITAR_FOTO_PRODUCTO':
      return `Quitó la foto de ${nombre}`;
    case 'CREAR_CATEGORIA':
      return `Creó la categoría ${nombre}`;
    case 'EDITAR_CATEGORIA':
      return `Editó la categoría ${nombre}`;
    case 'CREAR_MESA':
      return `Creó la mesa ${texto(d['numero'])} (${texto(d['zona'])})`;
    case 'EDITAR_MESA':
      return d['activa'] === false && r.antes?.['activa'] !== false
        ? `Eliminó la mesa ${texto(d['numero'])}`
        : `Editó la mesa ${texto(d['numero'])}`;
    case 'REGENERAR_QR':
      return `Generó un QR nuevo para la mesa ${texto(d['numero'])}`;
    case 'CREAR_RESERVA':
    case 'EDITAR_RESERVA':
    case 'CANCELAR_RESERVA':
    case 'RESERVA_NO_VINO': {
      const quien = `${texto(d['apellido'] ?? body['apellido'])}, ${texto(d['nombre'] ?? body['nombre'])}`;
      const verbo = {
        CREAR_RESERVA: 'Cargó la reserva de',
        EDITAR_RESERVA: 'Editó la reserva de',
        CANCELAR_RESERVA: 'Canceló la reserva de',
        RESERVA_NO_VINO: 'Marcó que no vino',
      }[r.accion];
      const personas = d['personas'] ?? body['personas'];
      return `${verbo} ${quien}${personas ? ` (${personas} personas)` : ''}`;
    }
    case 'CREAR_USUARIO':
      return `Creó el usuario ${texto(d['nombre'])} (${NOMBRE_ROL[d['rol'] as Rol] ?? ''})`;
    case 'EDITAR_USUARIO':
      if (r.antes?.['activo'] === true && d['activo'] === false)
        return `Desactivó a ${texto(d['nombre'])}`;
      if (r.antes?.['activo'] === false && d['activo'] === true)
        return `Reactivó a ${texto(d['nombre'])}`;
      return `Editó el usuario ${texto(d['nombre'])}`;
    case 'RESETEAR_PASSWORD':
      return `Le puso una contraseña nueva a ${texto(d['nombre'])}`;
    default:
      return nombreAccion(r.accion);
  }
}

// El motivo que se escribió al anular (o las observaciones del cierre de caja)
export function motivo(r: RegistroAuditoria): string | null {
  const body = r.datos?.body ?? {};
  const m = body['motivo'] ?? body['observaciones'];
  return typeof m === 'string' && m.trim() ? m : null;
}

// Acciones a mirar con atención: anulaciones, contraseñas, usuarios desactivados
// y cierres de caja con diferencia
export function esAlerta(r: RegistroAuditoria): boolean {
  if (r.accion.startsWith('ANULAR') || r.accion === 'RESETEAR_PASSWORD') return true;
  if (r.accion === 'CERRAR_TURNO') {
    const dif = r.despues?.['diferencia'];
    return typeof dif === 'number' && dif !== 0;
  }
  return r.accion === 'EDITAR_USUARIO' && r.despues?.['activo'] === false;
}

// ---------- Qué cambió (antes -> después) ----------

const NOMBRE_CAMPO: Record<string, string> = {
  nombre: 'Nombre',
  apellido: 'Apellido',
  descripcion: 'Descripción',
  precio: 'Precio',
  disponible: 'Disponible',
  vaACocina: 'Va a cocina',
  categoriaId: 'Categoría (n°)',
  imagenUrl: 'Foto',
  numero: 'Número',
  capacidad: 'Personas',
  zona: 'Zona',
  forma: 'Forma',
  ancho: 'Ancho',
  alto: 'Alto',
  posX: 'Posición X',
  posY: 'Posición Y',
  activa: 'Activa',
  activo: 'Activo',
  estado: 'Estado',
  rol: 'Rol',
  email: 'Email',
  qrToken: 'Código QR',
  tipo: 'Tipo',
  orden: 'Posición en la carta',
  total: 'Total',
  subtotal: 'Subtotal',
  descuento: 'Descuento',
  montoInicial: 'Efectivo inicial',
  efectivoEsperado: 'Efectivo esperado',
  efectivoDeclarado: 'Efectivo contado',
  diferencia: 'Diferencia',
  observaciones: 'Observaciones',
  fechaHora: 'Fecha y hora',
  personas: 'Personas',
  mesaId: 'Mesa (n°)',
  notas: 'Notas',
  telefono: 'Teléfono',
  cantidad: 'Cantidad',
  motivoAnulacion: 'Motivo',
  pagadoEn: 'Pagado',
  cerradoEn: 'Cerrado',
  cerradaEn: 'Cerrada',
  comensales: 'Comensales',
};

const CAMPOS_PLATA = new Set([
  'precio',
  'total',
  'subtotal',
  'descuento',
  'montoInicial',
  'efectivoEsperado',
  'efectivoDeclarado',
  'diferencia',
]);
const CAMPOS_FECHA = new Set(['fechaHora', 'pagadoEn', 'cerradoEn', 'cerradaEn']);
// Campos que no le interesan al dueño (fechas internas, ids)
const IGNORAR = new Set(['id', 'creadoEn', 'actualizadoEn', 'emitidoEn', 'abiertoEn', 'abiertaEn']);

const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23', // 24 horas: "21:30" y no "09:30 p. m."
});

// Muestra un valor según el campo: plata, fecha, sí/no...
export function mostrarValor(campo: string, valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
  if (CAMPOS_PLATA.has(campo)) return plata(valor);
  if (CAMPOS_FECHA.has(campo) && typeof valor === 'string')
    return formatoFecha.format(new Date(valor));
  if (campo === 'rol') return NOMBRE_ROL[valor as Rol] ?? String(valor);
  if (campo === 'password') return '***';
  return String(valor);
}

export interface Cambio {
  campo: string;
  antes: string;
  despues: string;
}

// Compara "antes" y "despues" campo por campo y devuelve solo lo que cambió.
// Solo mira valores simples (texto, número, sí/no); los objetos anidados se saltean.
export function cambios(r: RegistroAuditoria): Cambio[] {
  if (!r.antes || !r.despues) return [];
  const simple = (v: unknown) => v === null || ['string', 'number', 'boolean'].includes(typeof v);
  const claves = new Set([...Object.keys(r.antes), ...Object.keys(r.despues)]);
  return [...claves]
    .filter((c) => !IGNORAR.has(c))
    .filter((c) => simple(r.antes![c]) && simple(r.despues![c]))
    .filter((c) => r.antes![c] !== r.despues![c])
    .map((c) => ({
      campo: NOMBRE_CAMPO[c] ?? c,
      antes: mostrarValor(c, r.antes![c]),
      despues: mostrarValor(c, r.despues![c]),
    }));
}

// Lo que se mandó en el pedido (para las acciones que no tienen "antes", como crear algo)
export function datosEnviados(r: RegistroAuditoria): { campo: string; valor: string }[] {
  const body = r.datos?.body ?? {};
  return Object.entries(body)
    .filter(([, v]) => v === null || typeof v !== 'object')
    .map(([c, v]) => ({ campo: NOMBRE_CAMPO[c] ?? c, valor: mostrarValor(c, v) }));
}
