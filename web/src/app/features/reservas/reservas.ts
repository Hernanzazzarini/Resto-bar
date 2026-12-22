import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EstadoReserva, Reserva } from '../../core/models/reserva.model';
import { ReservasService } from '../../core/services/reservas.service';
import { TurnoService } from '../../core/services/turno.service';
import { EVENTOS, TiempoRealService } from '../../core/tiempo-real/tiempo-real.service';
import { hoyArgentina, sumarDias } from '../../core/utils/fechas';
import { mensajeError } from '../../core/utils/mensaje-error';
import { FormReserva } from './form-reserva/form-reserva';

const ESTADO: Record<EstadoReserva, string> = {
  CONFIRMADA: 'Confirmada',
  SENTADA: 'Llegó',
  CANCELADA: 'Cancelada',
  NO_VINO: 'No vino',
};

// Qué se está por confirmar en la ventanita
type Confirmacion = { tipo: 'cancelar' | 'noVino'; reserva: Reserva };

// Pantalla "Reservas" (dueño y encargado): la agenda de un día.
// Las reservas llegan por WhatsApp y el encargado las carga acá.
@Component({
  selector: 'app-reservas',
  imports: [DatePipe, RouterLink, FormReserva],
  templateUrl: './reservas.html',
  styleUrl: './reservas.css',
})
export class Reservas implements OnInit {
  private readonly servicio = inject(ReservasService);
  protected readonly turno = inject(TurnoService);
  protected readonly estado = ESTADO;
  protected readonly hoy = hoyArgentina();

  protected readonly fecha = signal(this.hoy);
  protected readonly reservas = signal<Reserva[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly trabajando = signal<number | null>(null); // id de la reserva en curso
  protected readonly aviso = signal<string | null>(null); // "Pérez se sentó en la mesa 4"

  // Ventanas
  protected readonly formulario = signal<{ reserva: Reserva | null } | null>(null);
  protected readonly confirmacion = signal<Confirmacion | null>(null);

  protected readonly esHoy = computed(() => this.fecha() === this.hoy);

  // Resumen del día (sin contar canceladas ni las que no vinieron)
  protected readonly resumen = computed(() => {
    const activas = this.reservas().filter(
      (r) => r.estado === 'CONFIRMADA' || r.estado === 'SENTADA',
    );
    return {
      reservas: activas.length,
      personas: activas.reduce((s, r) => s + r.personas, 0),
      porLlegar: activas.filter((r) => r.estado === 'CONFIRMADA').length,
    };
  });

  constructor() {
    this.turno.cargar();
    // Si se cortó la conexión y volvió, recarga
    inject(TiempoRealService)
      .alConectar()
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargar());
    // Una mesa cambió de estado (por ejemplo, otro encargado sentó una reserva)
    inject(TiempoRealService)
      .escuchar(EVENTOS.MESA_ESTADO)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargar());
  }

  ngOnInit(): void {
    this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      this.reservas.set(await this.servicio.delDia(this.fecha()));
      this.error.set(null);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  cambiarDia(fecha: string): void {
    if (!fecha) return;
    this.fecha.set(fecha);
    this.aviso.set(null);
    this.cargar();
  }

  moverDia(dias: number): void {
    this.cambiarDia(sumarDias(this.fecha(), dias));
  }

  // ---------- Acciones ----------

  alGuardar(reserva: Reserva): void {
    this.formulario.set(null);
    this.aviso.set(`Reserva de ${reserva.apellido} guardada: mesa ${reserva.mesa.numero}.`);
    this.cargar();
  }

  // El cliente llegó: se abre la mesa con los comensales de la reserva
  async sentar(reserva: Reserva): Promise<void> {
    await this.ejecutar(reserva, async () => {
      await this.servicio.sentar(reserva.id);
      this.aviso.set(`${reserva.apellido} se sentó en la mesa ${reserva.mesa.numero}.`);
    });
  }

  async confirmar(): Promise<void> {
    const c = this.confirmacion();
    if (!c) return;
    this.confirmacion.set(null);
    await this.ejecutar(c.reserva, async () => {
      if (c.tipo === 'cancelar') await this.servicio.cancelar(c.reserva.id);
      else await this.servicio.noVino(c.reserva.id);
    });
  }

  private async ejecutar(reserva: Reserva, accion: () => Promise<void>): Promise<void> {
    this.trabajando.set(reserva.id);
    this.error.set(null);
    try {
      await accion();
      await this.cargar();
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.trabajando.set(null);
    }
  }
}
