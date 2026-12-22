import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { MedioPago, Ticket } from '../models/ticket.model';
import { imprimirHtml } from '../utils/imprimir';

// Un cobro terminado: el Salón lo muestra arriba ("Mesa 7 cobrada · vuelto...")
export interface CobroHecho {
  titulo: string; // "Mesa 7"
  ticket: Ticket;
  vuelto: number;
}

// Tickets y cobros
@Injectable({ providedIn: 'root' })
export class CajaService {
  private readonly http = inject(HttpClient);

  // El último cobro completo. Vive acá (y no en el panel) porque al cobrarse,
  // la mesa queda libre y el panel de la cuenta desaparece.
  readonly ultimoCobro = signal<CobroHecho | null>(null);

  // GET /api/ordenes/7/ticket -> el ticket vigente de la cuenta (o null)
  async deOrden(ordenId: number): Promise<Ticket | null> {
    const { ticket } = await firstValueFrom(
      this.http.get<{ ticket: Ticket | null }>(`/api/ordenes/${ordenId}/ticket`),
    );
    return ticket;
  }

  // POST /api/ordenes/7/ticket -> "el cliente pidió la cuenta" (bloquea la cuenta)
  emitir(ordenId: number, descuento: number): Promise<Ticket> {
    return firstValueFrom(this.http.post<Ticket>(`/api/ordenes/${ordenId}/ticket`, { descuento }));
  }

  // POST /api/tickets/5/pagos -> cobrar con uno o varios medios
  async cobrar(
    ticketId: number,
    pagos: { medio: MedioPago; monto: number }[],
    datos: { titulo: string; vuelto: number },
  ): Promise<Ticket> {
    const ticket = await firstValueFrom(
      this.http.post<Ticket>(`/api/tickets/${ticketId}/pagos`, { pagos }),
    );
    if (ticket.estado === 'PAGADO') this.ultimoCobro.set({ ...datos, ticket });
    return ticket;
  }

  // POST /api/tickets/5/anular -> si estaba pendiente, la cuenta se puede volver a editar
  anular(ticketId: number, motivo: string): Promise<Ticket> {
    return firstValueFrom(this.http.post<Ticket>(`/api/tickets/${ticketId}/anular`, { motivo }));
  }

  // GET /api/tickets/5/imprimir -> la API arma el ticket de 80 mm y se manda a la impresora
  async imprimir(ticketId: number): Promise<void> {
    const html = await firstValueFrom(
      this.http.get(`/api/tickets/${ticketId}/imprimir`, { responseType: 'text' }),
    );
    imprimirHtml(html);
  }
}
