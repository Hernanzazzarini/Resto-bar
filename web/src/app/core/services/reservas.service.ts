import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Mesa } from '../models/mesa.model';
import { DatosReserva, Reserva, ReservaSentada } from '../models/reserva.model';

@Injectable({ providedIn: 'root' })
export class ReservasService {
  private readonly http = inject(HttpClient);

  // GET /api/reservas?fecha=2026-12-13 -> la agenda de ese día
  delDia(fecha: string): Promise<Reserva[]> {
    return firstValueFrom(this.http.get<Reserva[]>('/api/reservas', { params: { fecha } }));
  }

  // GET /api/reservas/mesas-libres -> mesas con lugar y sin otra reserva en ese horario
  mesasLibres(fechaHora: string, personas: number): Promise<Mesa[]> {
    return firstValueFrom(
      this.http.get<Mesa[]>('/api/reservas/mesas-libres', { params: { fechaHora, personas } }),
    );
  }

  // GET /api/reservas/mesa/4/proxima -> la reserva de esa mesa para ahora (la ve el mozo)
  async proximaDeMesa(mesaId: number): Promise<Reserva | null> {
    const { reserva } = await firstValueFrom(
      this.http.get<{ reserva: Reserva | null }>(`/api/reservas/mesa/${mesaId}/proxima`),
    );
    return reserva;
  }

  crear(datos: DatosReserva): Promise<Reserva> {
    return firstValueFrom(this.http.post<Reserva>('/api/reservas', datos));
  }

  actualizar(id: number, datos: Partial<DatosReserva>): Promise<Reserva> {
    return firstValueFrom(this.http.patch<Reserva>(`/api/reservas/${id}`, datos));
  }

  // El cliente llegó: abre la cuenta en la mesa (necesita turno abierto)
  sentar(id: number): Promise<ReservaSentada> {
    return firstValueFrom(this.http.post<ReservaSentada>(`/api/reservas/${id}/sentar`, {}));
  }

  cancelar(id: number): Promise<Reserva> {
    return firstValueFrom(this.http.post<Reserva>(`/api/reservas/${id}/cancelar`, {}));
  }

  noVino(id: number): Promise<Reserva> {
    return firstValueFrom(this.http.post<Reserva>(`/api/reservas/${id}/no-vino`, {}));
  }
}
