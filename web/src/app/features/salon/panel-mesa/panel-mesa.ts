import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { Comanda } from '../../../core/models/comanda.model';
import { Mesa } from '../../../core/models/mesa.model';
import { ItemOrden, Orden } from '../../../core/models/orden.model';
import { Producto } from '../../../core/models/producto.model';
import { Reserva } from '../../../core/models/reserva.model';
import { Ticket } from '../../../core/models/ticket.model';
import { CajaService } from '../../../core/services/caja.service';
import { CartaService } from '../../../core/services/carta.service';
import { OrdenesService } from '../../../core/services/ordenes.service';
import { ReservasService } from '../../../core/services/reservas.service';
import { EVENTOS, TiempoRealService } from '../../../core/tiempo-real/tiempo-real.service';
import { mensajeError } from '../../../core/utils/mensaje-error';
import { PrecioPipe } from '../../../core/utils/precio.pipe';
import { BuscadorProductos } from '../buscador-productos/buscador-productos';
import { CobroMesa } from '../cobro-mesa/cobro-mesa';

const ESTADO_COMANDA = {
  PENDIENTE: 'En espera',
  EN_PREPARACION: 'En preparación',
  LISTA: '¡Listo para llevar!',
  ENTREGADA: 'Entregado',
} as const;

// Qué se está por anular (se confirma en una ventanita)
type Anulacion = { tipo: 'item'; item: ItemOrden } | { tipo: 'mesa' };

// Panel de la derecha:
// - Mesa libre o reservada: abrirla eligiendo la cantidad de comensales.
// - Mesa ocupada: cargar productos, cambiar cantidades y notas, mandar a cocina,
//   marcar "entregado" y anular (dueño y encargado).
@Component({
  selector: 'app-panel-mesa',
  imports: [DatePipe, FormsModule, PrecioPipe, BuscadorProductos, CobroMesa],
  templateUrl: './panel-mesa.html',
  styleUrl: './panel-mesa.css',
})
export class PanelMesa {
  private readonly ordenesService = inject(OrdenesService);
  private readonly carta = inject(CartaService);
  private readonly auth = inject(AuthService);
  private readonly caja = inject(CajaService);
  private readonly reservas = inject(ReservasService);
  protected readonly estadoComanda = ESTADO_COMANDA;

  // ---------- Datos que recibe del Salón ----------
  readonly mesa = input.required<Mesa>();
  readonly orden = input<Orden | null>(null);
  readonly turnoAbierto = input(false);
  readonly ocupado = input(false); // true mientras se está abriendo la mesa
  readonly error = input<string | null>(null);

  // ---------- Avisos que manda al Salón ----------
  readonly abrir = output<number>(); // "abrir con N comensales"
  readonly cerrar = output<void>();
  readonly actualizada = output<Orden>(); // la cuenta cambió (para refrescar el croquis)
  readonly sentada = output<Orden>(); // llegó el cliente de la reserva: se abrió la cuenta

  // ---------- Estado del panel ----------
  protected readonly comensales = signal(2);
  protected readonly comandas = signal<Comanda[]>([]);
  protected readonly trabajando = signal(false); // mientras se espera a la API
  protected readonly errorAccion = signal<string | null>(null);
  protected readonly notaEditando = signal<number | null>(null); // id del ítem
  protected textoNota = '';
  protected readonly anulacion = signal<Anulacion | null>(null);
  protected motivo = '';
  protected readonly ticket = signal<Ticket | null>(null); // ticket emitido (cuenta pedida)
  protected readonly reserva = signal<Reserva | null>(null); // reserva de la mesa azul

  // ---------- Valores calculados ----------
  protected readonly puedeAnular = computed(() => this.auth.tieneRol('DUENO', 'ENCARGADO'));

  protected readonly activos = computed(() =>
    (this.orden()?.items ?? []).filter((i) => i.estado === 'ACTIVO'),
  );
  protected readonly anulados = computed(() =>
    (this.orden()?.items ?? []).filter((i) => i.estado === 'ANULADO'),
  );

  // Con el ticket emitido la cuenta queda bloqueada: no se agregan ni cambian productos
  protected readonly bloqueada = computed(() => this.ticket()?.estado === 'PENDIENTE');

  // Comidas cargadas que todavía no se mandaron a cocina (las bebidas no cuentan)
  protected readonly pendientesCocina = computed(
    () => this.activos().filter((i) => i.comandaId === null && this.vaACocina(i)).length,
  );

  constructor() {
    // Al elegir otra mesa, propone tantos comensales como su capacidad (máximo 4)
    const mesaId = computed(() => this.mesa().id);
    effect(() => {
      mesaId();
      untracked(() => {
        this.comensales.set(Math.min(this.mesa().capacidad, 4));
        this.errorAccion.set(null);
        this.notaEditando.set(null);
      });
    });

    // Si la mesa está reservada (azul), trae los datos de esa reserva
    const reservada = computed(() => (this.mesa().estado === 'RESERVADA' ? this.mesa().id : null));
    effect(() => {
      const id = reservada();
      untracked(() => {
        this.reserva.set(null);
        if (id) this.cargarReserva(id);
      });
    });

    // Cuando hay una cuenta, trae sus pedidos en cocina (y la carta actualizada)
    const ordenId = computed(() => this.orden()?.id ?? null);
    effect(() => {
      const id = ordenId();
      untracked(() => {
        this.comandas.set([]);
        if (id) this.cargarComandas(id);
      });
    });

    // Cada vez que la cuenta cambia (también en tiempo real), trae su ticket
    effect(() => {
      const orden = this.orden();
      untracked(() => {
        if (!orden) this.ticket.set(null);
        else this.cargarTicket(orden.id);
      });
    });

    // La cocina mueve un pedido de esta mesa: se actualiza solo
    inject(TiempoRealService)
      .escuchar<Comanda>(EVENTOS.COMANDA_ESTADO)
      .pipe(takeUntilDestroyed())
      .subscribe((comanda) => {
        if (comanda.ordenId !== this.orden()?.id) return;
        this.comandas.update((lista) => {
          const sinEsta = lista.filter((c) => c.id !== comanda.id);
          return comanda.estado === 'ENTREGADA' ? sinEsta : [...sinEsta, comanda];
        });
      });
  }

  // ---------- Acciones sobre la cuenta ----------

  // Tocar un producto del buscador: si ya hay uno igual sin enviar y sin notas, suma 1.
  // Si no, lo agrega como renglón nuevo.
  agregar(producto: Producto): void {
    const orden = this.orden();
    if (!orden) return;
    const igual = this.activos().find(
      (i) => i.productoId === producto.id && i.comandaId === null && !i.notas,
    );
    this.ejecutar(() =>
      igual
        ? this.ordenesService.actualizarItem(orden.id, igual.id, { cantidad: igual.cantidad + 1 })
        : this.ordenesService.agregarItems(orden.id, [{ productoId: producto.id, cantidad: 1 }]),
    );
  }

  cambiarCantidad(item: ItemOrden, delta: number): void {
    const cantidad = item.cantidad + delta;
    if (cantidad < 1 || cantidad > 99) return;
    this.ejecutar(() =>
      this.ordenesService.actualizarItem(this.orden()!.id, item.id, { cantidad }),
    );
  }

  editarNota(item: ItemOrden): void {
    this.textoNota = item.notas ?? '';
    this.notaEditando.set(item.id);
  }

  guardarNota(item: ItemOrden): void {
    this.notaEditando.set(null);
    if ((item.notas ?? '') === this.textoNota.trim()) return;
    this.ejecutar(() =>
      this.ordenesService.actualizarItem(this.orden()!.id, item.id, { notas: this.textoNota }),
    );
  }

  async enviarACocina(): Promise<void> {
    const orden = this.orden();
    if (!orden) return;
    await this.ejecutar(async () => {
      const comanda = await this.ordenesService.enviarACocina(orden.id);
      this.comandas.update((lista) => [...lista, comanda]);
      return this.ordenesService.porId(orden.id); // los ítems ahora figuran "enviados"
    });
  }

  async entregar(comanda: Comanda): Promise<void> {
    await this.ejecutar(async () => {
      await this.ordenesService.entregar(comanda.id);
      this.comandas.update((lista) => lista.filter((c) => c.id !== comanda.id));
    });
  }

  // ---------- Anular (dueño y encargado) ----------

  pedirAnulacion(anulacion: Anulacion): void {
    this.motivo = '';
    this.anulacion.set(anulacion);
  }

  async confirmarAnulacion(): Promise<void> {
    const anulacion = this.anulacion();
    const orden = this.orden();
    if (!anulacion || !orden) return;
    this.anulacion.set(null);
    await this.ejecutar(() =>
      anulacion.tipo === 'item'
        ? this.ordenesService.anularItem(orden.id, anulacion.item.id, this.motivo)
        : this.ordenesService.anularOrden(orden.id),
    );
  }

  cambiarComensales(delta: number): void {
    this.comensales.update((n) => Math.min(30, Math.max(1, n + delta)));
  }

  // ---------- Ayudantes ----------

  // ¿Este producto se prepara en cocina? (las bebidas no)
  protected vaACocina(item: ItemOrden): boolean {
    return this.carta.porId(item.productoId)?.vaACocina ?? true;
  }

  // Ejecuta una acción contra la API: muestra "trabajando", el error si falla,
  // y si devuelve la cuenta nueva se la pasa al Salón
  private async ejecutar(accion: () => Promise<Orden | void>): Promise<void> {
    this.trabajando.set(true);
    this.errorAccion.set(null);
    try {
      const orden = await accion();
      if (orden) this.actualizada.emit(orden);
    } catch (e) {
      this.errorAccion.set(mensajeError(e));
    } finally {
      this.trabajando.set(false);
    }
  }

  private async cargarTicket(ordenId: number): Promise<void> {
    try {
      const ticket = await this.caja.deOrden(ordenId);
      if (this.orden()?.id === ordenId) this.ticket.set(ticket);
    } catch (e) {
      this.errorAccion.set(mensajeError(e));
    }
  }

  private async cargarReserva(mesaId: number): Promise<void> {
    try {
      this.reserva.set(await this.reservas.proximaDeMesa(mesaId));
    } catch {
      this.reserva.set(null); // si falla, igual se puede abrir la mesa a mano
    }
  }

  // Llegó el cliente de la reserva: se abre la cuenta con sus comensales
  async sentarReserva(): Promise<void> {
    const r = this.reserva();
    if (!r) return;
    this.trabajando.set(true);
    this.errorAccion.set(null);
    try {
      const { orden } = await this.reservas.sentar(r.id);
      this.reserva.set(null);
      this.sentada.emit(orden);
    } catch (e) {
      this.errorAccion.set(mensajeError(e));
    } finally {
      this.trabajando.set(false);
    }
  }

  private async cargarComandas(ordenId: number): Promise<void> {
    try {
      const [comandas] = await Promise.all([
        this.ordenesService.comandas(ordenId),
        this.carta.cargar(),
      ]);
      if (this.orden()?.id === ordenId) this.comandas.set(comandas);
    } catch (e) {
      this.errorAccion.set(mensajeError(e));
    }
  }
}
