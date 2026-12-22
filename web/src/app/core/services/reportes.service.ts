import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Arqueo, VentasDelDia } from '../models/reporte.model';

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly http = inject(HttpClient);

  // GET /api/reportes/ventas-diarias?fecha=2026-12-13
  ventas(fecha: string): Promise<VentasDelDia> {
    return firstValueFrom(
      this.http.get<VentasDelDia>('/api/reportes/ventas-diarias', { params: { fecha } }),
    );
  }

  // GET /api/reportes/turnos/34 -> cuánto entró por cada medio y cuánto efectivo debería haber
  arqueo(turnoId: number): Promise<Arqueo> {
    return firstValueFrom(this.http.get<Arqueo>(`/api/reportes/turnos/${turnoId}`));
  }
}
