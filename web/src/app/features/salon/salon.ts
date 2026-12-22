import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { Mesa, MesaEstadoEvento } from '../../core/models/mesa.model';
import { Orden } from '../../core/models/orden.model';
import { numeroTicket } from '../../core/models/ticket.model';
import { CajaService } from '../../core/services/caja.service';
import { MesasService } from '../../core/services/mesas.service';
import { OrdenesService } from '../../core/services/ordenes.service';
import { TurnoService } from '../../core/services/turno.service';
import { EVENTOS, TiempoRealService } from '../../core/tiempo-real/tiempo-real.service';
import { mensajeError } from '../../core/utils/mensaje-error';
import { PrecioPipe } from '../../core/utils/precio.pipe';
import { PanelMesa } from './panel-mesa/panel-mesa';

// Mesa con su posición final en el plano y el texto chico que se muestra adentro
interface MesaEnPlano extends Mesa {
  x: number;
  y: number;
  detalle: string;
}

const ETIQUETA = { LIBRE: 'Libre', RESERVADA: 'Reservada', OCUPADA: 'Ocupada' } as const;
const horaCorta = (fecha: string | Date) =>
  new Date(fecha).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

@Component({
  selector: 'app-salon',
  imports: [FormsModule, PanelMesa, PrecioPipe],
  templateUrl: './salon.html',
  styleUrl: './salon.css',
})
export class Salon implements OnInit {
  private readonly mesasService = inject(MesasService);
  private readonly ordenesService = inject(OrdenesService);
  private readonly tiempoReal = inject(TiempoRealService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly turnoService = inject(TurnoService);
  protected readonly auth = inject(AuthService);
  protected readonly caja = inject(CajaService);
  protected readonly numeroTicket = numeroTicket;
  protected readonly etiqueta = ETIQUETA;

  // ---------- Estado de la pantalla ----------
  protected readonly mesas = signal<Mesa[]>([]);
  protected readonly ordenes = signal<Map<number, Orden>>(new Map()); // mesaId -> cuenta abierta
  protected readonly zona = signal<string>('');
  protected readonly seleccionadaId = signal<number | null>(null);
  protected readonly detalle = signal<Orden | null>(null); // cuenta de la mesa elegida, con productos
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly ahora = signal(new Date());
  protected readonly abriendo = signal(false); // mientras se abre una mesa
  protected readonly errorPanel = signal<string | null>(null);

  // Ventana "Abrir turno"
  protected readonly mostrarAbrirTurno = signal(false);
  protected montoInicial = 0;
  protected readonly errorTurno = signal<string | null>(null);

  // ---------- Valores calculados ----------
  protected readonly puedeAbrirTurno = computed(() => this.auth.tieneRol('DUENO', 'ENCARGADO'));

  protected readonly zonas = computed(() => [...new Set(this.mesas().map((m) => m.zona))]);

  // Las mesas de la zona elegida, ya ubicadas en el plano
  protected readonly mesasEnPlano = computed<MesaEnPlano[]>(() => {
    const deLaZona = this.mesas().filter((m) => m.zona === this.zona());
    return this.ubicar(deLaZona).map((m) => ({ ...m, detalle: this.textoDetalle(m) }));
  });

  // El plano crece si hay mesas más allá de 720 x 540
  protected readonly tamanoPlano = computed(() => {
    const mesas = this.mesasEnPlano();
    return {
      ancho: Math.max(720, ...mesas.map((m) => m.x + m.ancho + 30)),
      alto: Math.max(540, ...mesas.map((m) => m.y + m.alto + 30)),
    };
  });

  // Cuántas mesas hay de cada estado en la zona que se está viendo
  protected readonly contador = computed(() => {
    const total = { LIBRE: 0, RESERVADA: 0, OCUPADA: 0 };
    for (const m of this.mesasEnPlano()) total[m.estado]++;
    return total;
  });

  protected readonly seleccionada = computed(
    () => this.mesas().find((m) => m.id === this.seleccionadaId()) ?? null,
  );

  protected readonly fecha = computed(() =>
    this.ahora().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }),
  );
  protected readonly hora = computed(() => horaCorta(this.ahora()));

  constructor() {
    // Reloj del encabezado (se actualiza cada 30 segundos)
    const reloj = setInterval(() => this.ahora.set(new Date()), 30_000);
    this.destroyRef.onDestroy(() => clearInterval(reloj));
    this.escucharTiempoReal();
  }

  ngOnInit(): void {
    this.cargar();
  }

  // ---------- Carga inicial ----------
  async cargar(): Promise<void> {
    this.error.set(null);
    try {
      const [mesas, abiertas] = await Promise.all([
        this.mesasService.listar(),
        this.ordenesService.abiertas(),
        this.turnoService.cargar(),
      ]);
      this.mesas.set(mesas);
      this.ordenes.set(new Map(abiertas.filter((o) => o.mesa).map((o) => [o.mesa!.id, o])));
      if (!this.zonas().includes(this.zona())) this.zona.set(this.zonas()[0] ?? '');
      // Si había una mesa elegida, refresca su cuenta
      const id = this.seleccionadaId();
      if (id) this.detalle.set(await this.ordenesService.deMesa(id));
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  // ---------- Tiempo real: la API avisa y la pantalla se actualiza sola ----------
  private escucharTiempoReal(): void {
    // Una mesa cambió de estado (alguien la abrió, se cobró, se reservó...)
    this.tiempoReal
      .escuchar<MesaEstadoEvento>(EVENTOS.MESA_ESTADO)
      .pipe(takeUntilDestroyed())
      .subscribe(({ mesaId, estado }) => {
        this.mesas.update((lista) => lista.map((m) => (m.id === mesaId ? { ...m, estado } : m)));
      });

    // Una cuenta cambió (se abrió, se cargaron productos, se cerró...)
    this.tiempoReal
      .escuchar<Orden>(EVENTOS.ORDEN_ACTUALIZADA)
      .pipe(takeUntilDestroyed())
      .subscribe((orden) => this.aplicarOrden(orden));

    // Si se cortó la conexión y volvió, recarga todo por si se perdió algún aviso
    this.tiempoReal
      .alConectar()
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargar());
  }

  // ---------- Acciones ----------
  // Aplica una cuenta nueva o modificada: la que avisa la API en tiempo real
  // o la que devuelve el panel después de cargar productos, anular, etc.
  aplicarOrden(orden: Orden): void {
    const mesaId = orden.mesa?.id;
    if (orden.tipo !== 'MESA' || !mesaId) return;
    const abierta = orden.estado === 'ABIERTA';
    this.ordenes.update((mapa) => {
      const nuevo = new Map(mapa);
      if (abierta) nuevo.set(mesaId, orden);
      else nuevo.delete(mesaId);
      return nuevo;
    });
    // Si se cerró o anuló, la mesa queda libre
    if (!abierta) {
      this.mesas.update((lista) =>
        lista.map((m) =>
          m.id === mesaId && m.estado === 'OCUPADA' ? { ...m, estado: 'LIBRE' } : m,
        ),
      );
    }
    if (mesaId === this.seleccionadaId()) this.detalle.set(abierta ? orden : null);
  }

  async seleccionar(mesa: Mesa): Promise<void> {
    this.seleccionadaId.set(mesa.id);
    this.detalle.set(null);
    this.errorPanel.set(null);
    if (mesa.estado === 'OCUPADA') {
      try {
        this.detalle.set(await this.ordenesService.deMesa(mesa.id));
      } catch (e) {
        this.error.set(mensajeError(e));
      }
    }
  }

  cerrarPanel(): void {
    this.seleccionadaId.set(null);
    this.detalle.set(null);
  }

  // El panel lateral avisa "abrir con N comensales".
  // Si sale bien, la API avisa a TODAS las pantallas que la mesa está ocupada.
  async abrirMesa(comensales: number): Promise<void> {
    const mesa = this.seleccionada();
    if (!mesa) return;
    this.abriendo.set(true);
    this.errorPanel.set(null);
    try {
      this.mostrarOcupada(mesa.id, await this.ordenesService.abrir(mesa.id, comensales));
    } catch (e) {
      this.errorPanel.set(mensajeError(e));
    } finally {
      this.abriendo.set(false);
    }
  }

  // El panel avisa que se sentó al cliente de la reserva (ya abrió la cuenta)
  alSentarReserva(orden: Orden): void {
    const mesaId = this.seleccionadaId();
    if (mesaId) this.mostrarOcupada(mesaId, orden);
  }

  // Pinta la mesa como ocupada y muestra su cuenta en el panel
  private mostrarOcupada(mesaId: number, orden: Orden): void {
    this.mesas.update((lista) =>
      lista.map((m) => (m.id === mesaId ? { ...m, estado: 'OCUPADA' } : m)),
    );
    this.ordenes.update((mapa) => new Map(mapa).set(mesaId, orden));
    this.detalle.set(orden);
  }

  async abrirTurno(): Promise<void> {
    this.errorTurno.set(null);
    try {
      await this.turnoService.abrir(Number(this.montoInicial) || 0);
      this.mostrarAbrirTurno.set(false);
    } catch (e) {
      this.errorTurno.set(mensajeError(e));
    }
  }

  // ---------- Ayudantes ----------

  // Las mesas que todavía no tienen lugar en el croquis (posición 0,0)
  // se acomodan solas en filas, debajo de las demás
  private ubicar(mesas: Mesa[]): (Mesa & { x: number; y: number })[] {
    const conLugar = mesas.filter((m) => m.posX !== 0 || m.posY !== 0);
    const sinLugar = mesas.filter((m) => m.posX === 0 && m.posY === 0);
    let y = conLugar.length ? Math.max(...conLugar.map((m) => m.posY + m.alto)) + 30 : 30;
    let x = 30;
    const ubicadas = sinLugar.map((m) => {
      if (x + m.ancho > 690) {
        x = 30;
        y += 130;
      }
      const lugar = { ...m, x, y };
      x += m.ancho + 30;
      return lugar;
    });
    return [...conLugar.map((m) => ({ ...m, x: m.posX, y: m.posY })), ...ubicadas];
  }

  // Texto chico dentro de cada mesa: "4 personas", "3 · 20:15" o "Con reserva"
  private textoDetalle(mesa: Mesa): string {
    if (mesa.estado === 'OCUPADA') {
      const orden = this.ordenes().get(mesa.id);
      return orden ? `${orden.comensales} · ${horaCorta(orden.abiertaEn)}` : '';
    }
    if (mesa.estado === 'RESERVADA') return 'Con reserva';
    return `${mesa.capacidad} personas`;
  }
}
