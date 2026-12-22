import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Comanda, EstadoComanda } from '../../core/models/comanda.model';
import { Orden } from '../../core/models/orden.model';
import { PedidoParaLlevar } from '../../core/models/para-llevar.model';
import { numeroTicket } from '../../core/models/ticket.model';
import { CajaService } from '../../core/services/caja.service';
import { ParaLlevarService } from '../../core/services/para-llevar.service';
import { TurnoService } from '../../core/services/turno.service';
import { EVENTOS, TiempoRealService } from '../../core/tiempo-real/tiempo-real.service';
import { mensajeError } from '../../core/utils/mensaje-error';
import { PrecioPipe } from '../../core/utils/precio.pipe';
import { DetallePedido } from './detalle-pedido/detalle-pedido';
import { NuevoPedidoForm } from './nuevo-pedido/nuevo-pedido';

type Filtro = 'pendientes' | 'cobrados' | 'todos';

// Texto corto del estado en cocina para la lista
const COCINA: Record<EstadoComanda, string> = {
  PENDIENTE: 'En cocina',
  EN_PREPARACION: 'Preparándose',
  LISTA: 'Listo',
  ENTREGADA: 'Entregado',
};

// Pantalla "Para llevar": pedidos que llegan por WhatsApp.
// A la izquierda la lista del día; a la derecha el formulario de pedido nuevo o el detalle.
@Component({
  selector: 'app-para-llevar',
  imports: [DatePipe, PrecioPipe, NuevoPedidoForm, DetallePedido],
  templateUrl: './para-llevar.html',
  styleUrl: './para-llevar.css',
})
export class ParaLlevar implements OnInit {
  private readonly servicio = inject(ParaLlevarService);
  protected readonly caja = inject(CajaService);
  protected readonly cocina = COCINA;
  protected readonly numero = numeroTicket;

  protected readonly pedidos = signal<PedidoParaLlevar[]>([]);
  protected readonly filtro = signal<Filtro>('pendientes');
  protected readonly panel = signal<'nuevo' | number | null>(null); // 'nuevo' o el id de la orden
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly ahora = signal(Date.now());

  protected readonly filtrados = computed(() => {
    const f = this.filtro();
    return this.pedidos().filter((p) =>
      f === 'todos'
        ? true
        : f === 'pendientes'
          ? p.estadoOrden === 'ABIERTA'
          : p.estadoOrden === 'CERRADA',
    );
  });

  protected readonly cuenta = computed(() => ({
    pendientes: this.pedidos().filter((p) => p.estadoOrden === 'ABIERTA').length,
    cobrados: this.pedidos().filter((p) => p.estadoOrden === 'CERRADA').length,
  }));

  protected readonly seleccionado = computed(() => {
    const id = this.panel();
    return typeof id === 'number' ? (this.pedidos().find((p) => p.ordenId === id) ?? null) : null;
  });

  private recarga: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const tiempoReal = inject(TiempoRealService);
    inject(TurnoService).cargar();

    // Un pedido para llevar cambió (se cargó, se cobró, se anuló...)
    tiempoReal
      .escuchar<Orden>(EVENTOS.ORDEN_ACTUALIZADA)
      .pipe(takeUntilDestroyed())
      .subscribe((orden) => {
        if (orden.tipo === 'PARA_LLEVAR') this.recargarEnUnRato();
      });

    // La cocina avanzó un pedido para llevar
    tiempoReal
      .escuchar<Comanda>(EVENTOS.COMANDA_ESTADO)
      .pipe(takeUntilDestroyed())
      .subscribe((comanda) => {
        if (comanda.tipo === 'PARA_LLEVAR') this.recargarEnUnRato();
      });

    tiempoReal
      .alConectar()
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargar());

    // Reloj para "retira en 10 min" / "atrasado"
    const reloj = setInterval(() => this.ahora.set(Date.now()), 30_000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(reloj);
      clearTimeout(this.recarga);
    });
  }

  ngOnInit(): void {
    this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      this.pedidos.set(await this.servicio.listar());
      this.error.set(null);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  // Se cargó un pedido nuevo: se muestra su detalle
  async alCrear(orden: Orden): Promise<void> {
    await this.cargar();
    this.filtro.set('pendientes');
    this.panel.set(orden.id);
  }

  // "en 25 min", "hace 1 h 10 min" (atrasado) o "ahora"
  protected cuandoRetira(pedido: PedidoParaLlevar): string {
    const minutos = Math.round((new Date(pedido.horaRetiro).getTime() - this.ahora()) / 60_000);
    const total = Math.abs(minutos);
    if (total < 2) return 'ahora';
    if (total >= 24 * 60) return 'otro día';
    // 959 min -> "15 h 59 min"
    const texto = total >= 60 ? `${Math.floor(total / 60)} h ${total % 60} min` : `${total} min`;
    return minutos > 0 ? `en ${texto}` : `hace ${texto}`;
  }

  protected atrasado(pedido: PedidoParaLlevar): boolean {
    return pedido.estadoOrden === 'ABIERTA' && new Date(pedido.horaRetiro).getTime() < this.ahora();
  }

  private recargarEnUnRato(): void {
    clearTimeout(this.recarga);
    this.recarga = setTimeout(() => this.cargar(), 300);
  }
}
