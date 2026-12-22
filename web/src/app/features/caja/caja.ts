import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { Orden } from '../../core/models/orden.model';
import { Arqueo, Grupo, TicketVendido, VentasDelDia } from '../../core/models/reporte.model';
import { MedioPago, NOMBRE_MEDIO, numeroTicket } from '../../core/models/ticket.model';
import { Turno } from '../../core/models/turno.model';
import { CajaService } from '../../core/services/caja.service';
import { ReportesService } from '../../core/services/reportes.service';
import { TurnoService } from '../../core/services/turno.service';
import { EVENTOS, TiempoRealService } from '../../core/tiempo-real/tiempo-real.service';
import { hoyArgentina } from '../../core/utils/fechas';
import { mensajeError } from '../../core/utils/mensaje-error';
import { PrecioPipe } from '../../core/utils/precio.pipe';

const redondear = (n: number) => Math.round(n * 100) / 100;

// Pantalla "Caja y ventas" (dueño y encargado):
// - El turno actual: abrirlo, ver el arqueo en vivo y cerrarlo contando el efectivo.
// - Las ventas de un día: totales, por medio de pago, por usuario y la lista de tickets.
// - El historial de turnos con sus diferencias de caja.
@Component({
  selector: 'app-caja',
  imports: [DatePipe, FormsModule, PrecioPipe],
  templateUrl: './caja.html',
  styleUrl: './caja.css',
})
export class Caja implements OnInit {
  private readonly reportes = inject(ReportesService);
  private readonly auth = inject(AuthService);
  protected readonly turnoService = inject(TurnoService);
  protected readonly caja = inject(CajaService);
  protected readonly numero = numeroTicket;
  protected readonly hoy = hoyArgentina();

  // ---------- Datos ----------
  protected readonly fecha = signal(this.hoy);
  protected readonly ventas = signal<VentasDelDia | null>(null);
  protected readonly arqueo = signal<Arqueo | null>(null); // del turno abierto
  protected readonly historial = signal<Turno[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  // ---------- Ventanas ----------
  protected readonly ventana = signal<'abrir' | 'cerrar' | 'anular' | null>(null);
  protected readonly trabajando = signal(false);
  protected readonly errorVentana = signal<string | null>(null);
  protected montoInicial = 0;
  protected efectivoContado: number | null = null;
  protected observaciones = '';
  protected ticketAnular: TicketVendido | null = null;
  protected motivo = '';
  protected readonly ultimoCierre = signal<Turno | null>(null); // para mostrar la diferencia

  // ---------- Valores calculados ----------
  protected readonly esDueno = computed(() => this.auth.tieneRol('DUENO'));

  // Para las barras: qué porcentaje del total representa cada medio
  protected readonly medios = computed(() => this.conPorcentaje(this.ventas()?.porMedio ?? []));
  protected readonly mediosTurno = computed(() =>
    this.conPorcentaje(this.arqueo()?.porMedio ?? []),
  );

  private recarga: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const tiempoReal = inject(TiempoRealService);

    // Se cobró una cuenta en otra pantalla: se actualizan las ventas y el arqueo
    tiempoReal
      .escuchar<Orden>(EVENTOS.ORDEN_ACTUALIZADA)
      .pipe(takeUntilDestroyed())
      .subscribe((orden) => {
        if (orden.estado === 'CERRADA') this.recargarEnUnRato();
      });

    // Alguien abrió o cerró el turno
    tiempoReal
      .escuchar(EVENTOS.TURNO_CAMBIO)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.recargarEnUnRato());

    inject(DestroyRef).onDestroy(() => clearTimeout(this.recarga));
  }

  ngOnInit(): void {
    this.cargar();
  }

  async cargar(): Promise<void> {
    this.error.set(null);

    // 1) El turno y su arqueo van primero y por separado:
    //    si después falla otra cosa (por ejemplo las ventas), igual se puede cerrar el turno
    try {
      await this.turnoService.cargar();
      const turno = this.turnoService.turno();
      this.arqueo.set(turno ? await this.reportes.arqueo(turno.id) : null);
    } catch (e) {
      this.error.set(mensajeError(e));
    }

    // 2) Las ventas del día y el historial de turnos
    try {
      const [ventas, historial] = await Promise.all([
        this.reportes.ventas(this.fecha()),
        this.turnoService.historial(),
      ]);
      this.ventas.set(ventas);
      this.historial.set(historial.filter((t) => t.estado === 'CERRADO').slice(0, 10));
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  cambiarFecha(fecha: string): void {
    if (!fecha) return;
    this.fecha.set(fecha);
    this.cargar();
  }

  // ---------- Turno ----------

  abrirVentana(ventana: 'abrir' | 'cerrar'): void {
    this.montoInicial = 0;
    this.efectivoContado = null;
    this.observaciones = '';
    this.errorVentana.set(null);
    this.ventana.set(ventana);
  }

  async abrirTurno(): Promise<void> {
    await this.ejecutar(async () => {
      await this.turnoService.abrir(Number(this.montoInicial) || 0);
      this.ultimoCierre.set(null);
    });
  }

  // Lo que daría el cierre con lo contado: positivo = sobra, negativo = falta
  protected diferenciaPrevia(): number | null {
    const esperado = this.arqueo()?.caja.efectivoEsperado;
    if (this.efectivoContado === null || esperado === undefined) return null;
    return redondear(Number(this.efectivoContado) - esperado);
  }

  async cerrarTurno(): Promise<void> {
    const turno = this.turnoService.turno();
    if (!turno || this.efectivoContado === null) return;
    await this.ejecutar(async () => {
      const cerrado = await this.turnoService.cerrar(
        turno.id,
        Number(this.efectivoContado),
        this.observaciones.trim() || undefined,
      );
      this.ultimoCierre.set(cerrado);
    });
  }

  // ---------- Tickets ----------

  async reimprimir(ticket: TicketVendido): Promise<void> {
    try {
      await this.caja.imprimir(ticket.id);
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }

  // Solo el dueño puede anular un ticket ya cobrado (deja de contar en las ventas)
  pedirAnulacion(ticket: TicketVendido): void {
    this.ticketAnular = ticket;
    this.motivo = '';
    this.errorVentana.set(null);
    this.ventana.set('anular');
  }

  async anularTicket(): Promise<void> {
    const ticket = this.ticketAnular;
    if (!ticket) return;
    await this.ejecutar(() => this.caja.anular(ticket.id, this.motivo).then(() => undefined));
  }

  // ---------- Ayudantes ----------

  protected abs(n: number): number {
    return Math.abs(n);
  }

  protected nombreMedio(clave: string): string {
    return NOMBRE_MEDIO[clave as MedioPago] ?? clave;
  }

  private conPorcentaje(grupos: Grupo[]) {
    const total = grupos.reduce((s, g) => s + g.total, 0);
    return grupos.map((g) => ({
      ...g,
      porcentaje: total ? Math.round((g.total / total) * 100) : 0,
    }));
  }

  // Corre una acción de una ventana; si sale bien, la cierra y recarga todo
  private async ejecutar(accion: () => Promise<void>): Promise<void> {
    this.trabajando.set(true);
    this.errorVentana.set(null);
    try {
      await accion();
      this.ventana.set(null);
      await this.cargar();
    } catch (e) {
      this.errorVentana.set(mensajeError(e));
    } finally {
      this.trabajando.set(false);
    }
  }

  // Si llegan varios avisos seguidos, recarga una sola vez
  private recargarEnUnRato(): void {
    clearTimeout(this.recarga);
    this.recarga = setTimeout(() => this.cargar(), 400);
  }
}
