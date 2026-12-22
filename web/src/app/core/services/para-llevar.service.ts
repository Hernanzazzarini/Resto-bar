import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Orden } from '../models/orden.model';
import { NuevoPedido, PedidoParaLlevar } from '../models/para-llevar.model';

@Injectable({ providedIn: 'root' })
export class ParaLlevarService {
  private readonly http = inject(HttpClient);

  // GET /api/para-llevar -> los de hoy + los que siguen sin cobrar de días anteriores
  listar(): Promise<PedidoParaLlevar[]> {
    return firstValueFrom(this.http.get<PedidoParaLlevar[]>('/api/para-llevar'));
  }

  // POST /api/para-llevar -> crea el pedido y manda las comidas a la cocina
  crear(pedido: NuevoPedido): Promise<Orden> {
    return firstValueFrom(this.http.post<Orden>('/api/para-llevar', pedido));
  }
}
