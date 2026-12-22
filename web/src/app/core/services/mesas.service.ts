import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { DatosMesa, Mesa, PosicionMesa } from '../models/mesa.model';

@Injectable({ providedIn: 'root' })
export class MesasService {
  private readonly http = inject(HttpClient);

  // GET /api/mesas -> las mesas activas, con su posición en el croquis
  listar(): Promise<Mesa[]> {
    return firstValueFrom(this.http.get<Mesa[]>('/api/mesas'));
  }

  // ---------- Editor del croquis (solo el dueño) ----------

  crear(datos: DatosMesa): Promise<Mesa> {
    return firstValueFrom(this.http.post<Mesa>('/api/mesas', datos));
  }

  actualizar(id: number, datos: Partial<DatosMesa>): Promise<Mesa> {
    return firstValueFrom(this.http.patch<Mesa>(`/api/mesas/${id}`, datos));
  }

  // Las mesas no se borran de la base: se marcan como inactivas
  eliminar(id: number): Promise<Mesa> {
    return firstValueFrom(this.http.patch<Mesa>(`/api/mesas/${id}`, { activa: false }));
  }

  // Guarda de una vez todas las mesas que se movieron en el croquis
  guardarPosiciones(posiciones: PosicionMesa[]): Promise<Mesa[]> {
    return firstValueFrom(this.http.patch<Mesa[]>('/api/mesas/posiciones', { posiciones }));
  }

  // ---------- QR ----------

  // La dirección que abre el cliente al escanear el QR
  async urlCarta(id: number): Promise<string> {
    const { url } = await firstValueFrom(this.http.get<{ url: string }>(`/api/mesas/${id}/qr-url`));
    return url;
  }

  // La imagen del QR. Se pide con HttpClient (y no con <img src>) porque la API
  // exige el token de login, y un <img> no lo manda.
  imagenQr(id: number): Promise<Blob> {
    return firstValueFrom(this.http.get(`/api/mesas/${id}/qr`, { responseType: 'blob' }));
  }

  // Código nuevo: el QR impreso anterior deja de funcionar
  regenerarQr(id: number): Promise<Mesa> {
    return firstValueFrom(this.http.post<Mesa>(`/api/mesas/${id}/regenerar-qr`, {}));
  }
}
