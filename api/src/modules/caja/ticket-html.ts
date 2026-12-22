import { Ticket } from './entities/ticket.entity';

// Arma el ticket como página HTML de 80 mm de ancho (impresora térmica).
// Se abre en el navegador y se imprime con Ctrl/Cmd + P (o se guarda como PDF).

const pesos = (n: number) =>
  n.toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
  });

const fechaHora = (d: Date) =>
  new Date(d).toLocaleString('es-AR', {
    timeZone: 'America/Argentina/Cordoba',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

// Evita que un texto rompa el HTML (por ejemplo, un nombre con "<")
const esc = (t: string | null | undefined) =>
  (t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function ticketHtml(ticket: Ticket & { pagado: number }): string {
  const d = ticket.detalle;
  const donde = d.mesa ? `Mesa ${d.mesa}` : `Para llevar · ${esc(d.cliente)}`;
  const items = d.items
    .map(
      (i) => `
      <div>${i.cantidad} x ${esc(i.nombre)}</div>
      <div class="fila sub"><span>${pesos(i.precioUnitario)} c/u</span><span>${pesos(i.subtotal)}</span></div>`,
    )
    .join('');
  const pagos = (ticket.pagos ?? [])
    .map(
      (p) =>
        `<div class="fila"><span>${p.medio}</span><span>${pesos(p.monto)}</span></div>`,
    )
    .join('');
  const numero = String(ticket.numero).padStart(8, '0');

  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Ticket ${numero}</title>
<style>
  @page { size: 80mm auto; margin: 0; }
  html { background: #fff; color-scheme: light; }
  body { width: 72mm; margin: 4mm; font: 12px/1.4 'Courier New', monospace; color: #000; }
  .centro { text-align: center; } .grande { font-size: 16px; font-weight: bold; }
  .fila { display: flex; justify-content: space-between; } .sub { color: #333; }
  hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
  .total { font-size: 15px; font-weight: bold; }
  .anulado { border: 2px solid #000; text-align: center; font-weight: bold; padding: 4px; }
</style></head>
<body>
  <div class="centro grande">${esc(d.local.nombre)}</div>
  ${d.local.direccion ? `<div class="centro">${esc(d.local.direccion)}</div>` : ''}
  ${d.local.cuit ? `<div class="centro">CUIT ${esc(d.local.cuit)}</div>` : ''}
  <hr>
  <div class="fila"><span>Ticket N°</span><b>0001-${numero}</b></div>
  <div class="fila"><span>Fecha</span><span>${fechaHora(ticket.emitidoEn)}</span></div>
  <div class="fila"><span>${d.mesa ? 'Mesa' : 'Pedido'}</span><b>${donde}</b></div>
  <div class="fila"><span>Atendió</span><span>${esc(d.atendio)}</span></div>
  <div class="fila"><span>Encargado</span><span>${esc(d.encargado)}</span></div>
  <hr>
  ${items}
  <hr>
  ${
    ticket.descuento > 0
      ? `<div class="fila"><span>Subtotal</span><span>${pesos(ticket.subtotal)}</span></div>
  <div class="fila"><span>Descuento</span><span>-${pesos(ticket.descuento)}</span></div>`
      : ''
  }
  <div class="fila total"><span>TOTAL</span><span>${pesos(ticket.total)}</span></div>
  ${pagos ? `<hr>${pagos}` : ''}
  ${ticket.estado === 'ANULADO' ? `<hr><div class="anulado">ANULADO</div>` : ''}
  <hr>
  <div class="centro">Comprobante no válido como factura</div>
  <div class="centro"><b>¡Gracias por tu visita!</b></div>
</body></html>`;
}
