import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Comanda } from '../models/comanda.model';
import { Orden } from '../models/orden.model';

// Todo lo que se hace con una cuenta: abrirla, cargar productos, mandar a cocina, anular...
@Injectable({ providedIn: 'root' })
export class OrdenesService {
  private readonly http = inject(HttpClient);

  // GET /api/ordenes/abiertas -> todas las cuentas abiertas ahora
  abiertas(): Promise<Orden[]> {
    return firstValueFrom(this.http.get<Orden[]>('/api/ordenes/abiertas'));
  }

  // GET /api/ordenes/mesa/7 -> la cuenta abierta de esa mesa, con sus productos (o null)
  async deMesa(mesaId: number): Promise<Orden | null> {
    const { orden } = await firstValueFrom(
      this.http.get<{ orden: Orden | null }>(`/api/ordenes/mesa/${mesaId}`),
    );
    return orden;
  }

  // GET /api/ordenes/12 -> una cuenta con sus productos
  porId(id: number): Promise<Orden> {
    return firstValueFrom(this.http.get<Orden>(`/api/ordenes/${id}`));
  }

  // POST /api/ordenes -> abre la mesa (necesita turno abierto)
  abrir(mesaId: number, comensales: number): Promise<Orden> {
    return firstValueFrom(this.http.post<Orden>('/api/ordenes', { mesaId, comensales }));
  }

  // POST /api/ordenes/12/items -> cargar productos
  agregarItems(ordenId: number, items: { productoId: number; cantidad: number }[]) {
    return firstValueFrom(this.http.post<Orden>(`/api/ordenes/${ordenId}/items`, { items }));
  }

  // PATCH /api/ordenes/12/items/5 -> cambiar cantidad o notas (solo si no se envió a cocina)
  actualizarItem(ordenId: number, itemId: number, cambios: { cantidad?: number; notas?: string }) {
    return firstValueFrom(
      this.http.patch<Orden>(`/api/ordenes/${ordenId}/items/${itemId}`, cambios),
    );
  }

  // POST /api/ordenes/12/items/5/anular -> solo dueño y encargado
  anularItem(ordenId: number, itemId: number, motivo: string) {
    return firstValueFrom(
      this.http.post<Orden>(`/api/ordenes/${ordenId}/items/${itemId}/anular`, { motivo }),
    );
  }

  // POST /api/ordenes/12/anular -> mesa abierta por error (sin productos)
  anularOrden(ordenId: number) {
    return firstValueFrom(this.http.post<Orden>(`/api/ordenes/${ordenId}/anular`, {}));
  }

  // ---------- Cocina ----------

  // POST /api/ordenes/12/comandas -> "Enviar a cocina" (solo las comidas nuevas)
  enviarACocina(ordenId: number): Promise<Comanda> {
    return firstValueFrom(this.http.post<Comanda>(`/api/ordenes/${ordenId}/comandas`, {}));
  }

  // GET /api/ordenes/12/comandas -> pedidos de la mesa que todavía no se entregaron
  comandas(ordenId: number): Promise<Comanda[]> {
    return firstValueFrom(this.http.get<Comanda[]>(`/api/ordenes/${ordenId}/comandas`));
  }

  // PATCH /api/comandas/3/entregar -> el mozo llevó el pedido a la mesa
  entregar(comandaId: number): Promise<Comanda> {
    return firstValueFrom(this.http.patch<Comanda>(`/api/comandas/${comandaId}/entregar`, {}));
  }
}