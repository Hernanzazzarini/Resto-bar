import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../../core/auth/auth.service';
import { Orden } from '../../../core/models/orden.model';
import { MedioPago, NOMBRE_MEDIO, numeroTicket, Ticket } from '../../../core/models/ticket.model';
import { CajaService } from '../../../core/services/caja.service';
import { mensajeError } from '../../../core/utils/mensaje-error';
import { PrecioPipe } from '../../../core/utils/precio.pipe';

// Un renglón de la ventana "Cobrar": medio + monto
interface FilaPago {
  medio: MedioPago;
  monto: number;
}

const redondear = (n: number) => Math.round(n * 100) / 100;

// La parte de "cuenta" del panel de la mesa:
// - Sin ticket: botón "Emitir ticket" (el cliente pidió la cuenta).
// - Con ticket: total, pagos, y los botones Cobrar / Imprimir / Anular ticket.
// Emitir, cobrar y anular lo hacen solo el dueño y el encargado.
@Component({
  selector: 'app-cobro-mesa',
  imports: [FormsModule, DatePipe, PrecioPipe],
  templateUrl: './cobro-mesa.html',
  styleUrl: './cobro-mesa.css',
})
export class CobroMesa {
  private readonly caja = inject(CajaService);
  private readonly auth = inject(AuthService);

  readonly orden = input.required<Orden>();
  readonly ticket = input<Ticket | null>(null);
  readonly titulo = input.required<string>(); // "Mesa 7"
  readonly hayProductos = input(false);
  readonly sinEnviar = input(0); // comidas que todavía no se mandaron a cocina

  // Avisa al panel que el ticket cambió (emitido, pago parcial o anulado)
  readonly cambio = output<Ticket | null>();

  protected readonly medios = Object.entries(NOMBRE_MEDIO) as [MedioPago, string][];
  protected readonly nombreMedio = NOMBRE_MEDIO;
  protected readonly numero = numeroTicket;

  protected readonly puedeCobrar = computed(() => this.auth.tieneRol('DUENO', 'ENCARGADO'));
  protected readonly ventana = signal<'emitir' | 'cobrar' | 'anular' | null>(null);
  protected readonly trabajando = signal(false);
  protected readonly error = signal<string | null>(null);

  // Campos de las ventanas
  protected descuento = 0;
  protected imprimirAlEmitir = true;
  protected filas: FilaPago[] = [];
  protected pagaCon: number | null = null; // con cuánto efectivo paga el cliente
  protected motivo = '';

  private destruido = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destruido = true));
  }

  // ---------- Emitir ticket ----------

  abrirEmitir(): void {
    this.descuento = 0;
    this.error.set(null);
    this.ventana.set('emitir');
  }

  protected totalConDescuento(): number {
    return redondear(this.orden().total - (Number(this.descuento) || 0));
  }

  async emitir(): Promise<void> {
    await this.ejecutar(async () => {
      const ticket = await this.caja.emitir(this.orden().id, Number(this.descuento) || 0);
      this.avisar(ticket);
      if (this.imprimirAlEmitir) await this.caja.imprimir(ticket.id);
    });
  }

  // ---------- Cobrar ----------

  abrirCobrar(): void {
    const ticket = this.ticket();
    if (!ticket) return;
    // Arranca con todo en efectivo; se puede cambiar o dividir
    this.filas = [{ medio: 'EFECTIVO', monto: ticket.restante }];
    this.pagaCon = null;
    this.error.set(null);
    this.ventana.set('cobrar');
  }

  agregarFila(): void {
    this.filas = [...this.filas, { medio: 'MERCADOPAGO', monto: Math.max(0, this.falta()) }];
  }

  quitarFila(indice: number): void {
    this.filas = this.filas.filter((_, i) => i !== indice);
  }

  // Lo que se está cargando en la ventana
  protected suma(): number {
    return redondear(this.filas.reduce((s, f) => s + (Number(f.monto) || 0), 0));
  }

  // Lo que todavía no se asignó a ningún medio (negativo = se pasó)
  protected falta(): number {
    return redondear((this.ticket()?.restante ?? 0) - this.suma());
  }

  protected efectivo(): number {
    return redondear(
      this.filas
        .filter((f) => f.medio === 'EFECTIVO')
        .reduce((s, f) => s + (Number(f.monto) || 0), 0),
    );
  }

  // Vuelto: si paga con $20.000 un efectivo de $15.800 -> $4.200
  protected vuelto(): number {
    const pagaCon = Number(this.pagaCon) || 0;
    return pagaCon > this.efectivo() ? redondear(pagaCon - this.efectivo()) : 0;
  }

  protected cobroValido(): boolean {
    return this.suma() > 0 && this.falta() >= 0 && this.filas.every((f) => Number(f.monto) > 0);
  }

  async cobrar(): Promise<void> {
    const ticket = this.ticket();
    if (!ticket || !this.cobroValido()) return;
    const pagos = this.filas.map((f) => ({ medio: f.medio, monto: redondear(Number(f.monto)) }));
    await this.ejecutar(async () => {
      const resultado = await this.caja.cobrar(ticket.id, pagos, {
        titulo: this.titulo(),
        vuelto: this.vuelto(),
      });
      // Si quedó PAGADO, la mesa se libera y el Salón muestra el aviso de cobro
      this.avisar(resultado.estado === 'PAGADO' ? null : resultado);
    });
  }

  // ---------- Imprimir y anular ----------

  async imprimir(): Promise<void> {
    const ticket = this.ticket();
    if (ticket) await this.ejecutar(() => this.caja.imprimir(ticket.id), false);
  }

  abrirAnular(): void {
    this.motivo = '';
    this.error.set(null);
    this.ventana.set('anular');
  }

  async anular(): Promise<void> {
    const ticket = this.ticket();
    if (!ticket) return;
    await this.ejecutar(async () => {
      await this.caja.anular(ticket.id, this.motivo);
      this.avisar(null); // la cuenta se puede volver a editar
    });
  }

  // ---------- Ayudantes ----------

  private avisar(ticket: Ticket | null): void {
    if (!this.destruido) this.cambio.emit(ticket);
  }

  // Corre una acción: "trabajando", error en pantalla, y cierra la ventana si salió bien
  private async ejecutar(accion: () => Promise<void>, cerrarVentana = true): Promise<void> {
    this.trabajando.set(true);
    this.error.set(null);
    try {
      await accion();
      if (cerrarVentana) this.ventana.set(null);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.trabajando.set(false);
    }
  }
}
