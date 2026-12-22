import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { RegistroAuditoria } from '../models/auditoria.model';

// Pantalla "Auditoría" (solo el dueño)
@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);

  // GET /api/auditoria?fecha=2026-12-18&limite=500 -> todo lo de ese día, lo más nuevo primero
  delDia(fecha: string): Promise<RegistroAuditoria[]> {
    return firstValueFrom(
      this.http.get<RegistroAuditoria[]>('/api/auditoria', {
        params: { fecha, limite: LIMITE },
      }),
    );
  }
}

// La API devuelve como máximo 500 registros por pedido
export const LIMITE = 500;
