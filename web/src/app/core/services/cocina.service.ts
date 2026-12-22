import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Comanda } from '../models/comanda.model';

@Injectable({ providedIn: 'root' })
export class CocinaService {
  private readonly http = inject(HttpClient);

  // GET /api/cocina/comandas -> pedidos activos, del más viejo al más nuevo
  activas(): Promise<Comanda[]> {
    return firstValueFrom(this.http.get<Comanda[]>('/api/cocina/comandas'));
  }

  // PATCH /api/comandas/3/estado -> botones "Empezar" y "Listo"
  cambiarEstado(id: number, estado: 'EN_PREPARACION' | 'LISTA'): Promise<Comanda> {
    return firstValueFrom(this.http.patch<Comanda>(`/api/comandas/${id}/estado`, { estado }));
  }
}
