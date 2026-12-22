import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Turno } from '../models/turno.model';
import { EVENTOS, TiempoRealService } from '../tiempo-real/tiempo-real.service';

// Sabe si hay un turno abierto. Sin turno abierto no se pueden abrir mesas.
@Injectable({ providedIn: 'root' })
export class TurnoService {
  private readonly http = inject(HttpClient);

  readonly turno = signal<Turno | null>(null);
  readonly abierto = computed(() => this.turno()?.estado === 'ABIERTO');

  constructor() {
    // Si otro usuario abre o cierra el turno, todas las pantallas se enteran
    inject(TiempoRealService)
      .escuchar<{ turno: Turno | null }>(EVENTOS.TURNO_CAMBIO)
      .subscribe(({ turno }) => this.turno.set(turno?.estado === 'ABIERTO' ? turno : null));
  }

  // GET /api/turnos/actual
  async cargar(): Promise<void> {
    const { turno } = await firstValueFrom(
      this.http.get<{ turno: Turno | null }>('/api/turnos/actual'),
    );
    this.turno.set(turno);
  }

  // POST /api/turnos/34/cerrar -> cierre con el efectivo contado (devuelve la diferencia)
  async cerrar(id: number, efectivoDeclarado: number, observaciones?: string): Promise<Turno> {
    const turno = await firstValueFrom(
      this.http.post<Turno>(`/api/turnos/${id}/cerrar`, { efectivoDeclarado, observaciones }),
    );
    this.turno.set(null);
    return turno;
  }

  // GET /api/turnos -> los últimos 50 turnos
  historial(): Promise<Turno[]> {
    return firstValueFrom(this.http.get<Turno[]>('/api/turnos'));
  }

  // POST /api/turnos/abrir (solo dueño y encargado)
  async abrir(montoInicial: number): Promise<void> {
    const turno = await firstValueFrom(
      this.http.post<Turno>('/api/turnos/abrir', { montoInicial }),
    );
    this.turno.set(turno);
  }
}
