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
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Comanda } from '../../../core/models/comanda.model';
import { Orden } from '../../../core/models/orden.model';
import { PedidoParaLlevar } from '../../../core/models/para-llevar.model';
import { numeroTicket, Ticket } from '../../../core/models/ticket.model';
import { CajaService } from '../../../core/services/caja.service';
import { OrdenesService } from '../../../core/services/ordenes.service';
import { mensajeError } from '../../../core/utils/mensaje-error';
import { PrecioPipe } from '../../../core/utils/precio.pipe';
import { CobroMesa } from '../../salon/cobro-mesa/cobro-mesa';

const ESTADO_COCINA = {
  PENDIENTE: 'En cocina · todavía no empezaron',
  EN_PREPARACION: 'En cocina · preparándose',
  LISTA: '¡Listo para entregar!',
  ENTREGADA: 'Entregado',
} as const;

// Panel con el detalle de un pedido para llevar:
// qué pidió, cómo va en la cocina, y el cobro (el mismo componente que usan las mesas).
@Component({
  selector: 'app-detalle-pedido',
  imports: [DatePipe, FormsModule, PrecioPipe, CobroMesa],
  templateUrl: './detalle-pedido.html',
  styleUrl: './detalle-pedido.css',
})
export class DetallePedido {
  private readonly ordenes = inject(OrdenesService);
  protected readonly caja = inject(CajaService);
  protected readonly estadoCocina = ESTADO_COCINA;
  protected readonly numero = numeroTicket;

  readonly pedido = input.required<PedidoParaLlevar>();
  readonly cerrar = output<void>();
  readonly cambio = output<void>(); // algo cambió: la lista se recarga

  protected readonly orden = signal<Orden | null>(null);
  protected readonly ticket = signal<Ticket | null>(null);
  protected readonly comandas = signal<Comanda[]>([]);
  protected readonly trabajando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly cancelando = signal(false); // ventana "Cancelar pedido"
  protected motivo = '';

  protected readonly activos = computed(() =>
    (this.orden()?.items ?? []).filter((i) => i.estado === 'ACTIVO'),
  );
  protected readonly titulo = computed(() => `Para llevar · ${this.pedido().cliente}`);
  protected readonly abierto = computed(() => this.pedido().estadoOrden === 'ABIERTA');

  constructor() {
    // Cada vez que el pedido cambia (también en tiempo real), trae el detalle actualizado
    effect(() => {
      const pedido = this.pedido();
      untracked(() => this.cargar(pedido.ordenId));
    });
  }

  async cargar(ordenId: number): Promise<void> {
    try {
      const [orden, ticket, comandas] = await Promise.all([
        this.ordenes.porId(ordenId),
        this.caja.deOrden(ordenId),
        this.ordenes.comandas(ordenId),
      ]);
      if (this.pedido().ordenId !== ordenId) return; // ya eligieron otro
      this.orden.set(orden);
      this.ticket.set(ticket);
      this.comandas.set(comandas);
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }

  // El cliente pasó a buscar el pedido que la cocina dejó listo
  async entregar(comanda: Comanda): Promise<void> {
    await this.ejecutar(() => this.ordenes.entregar(comanda.id));
  }

  // Cancelar el pedido (por ejemplo, el cliente avisó que no viene):
  // se anulan los productos con el motivo y después la cuenta
  async cancelar(): Promise<void> {
    const orden = this.orden();
    if (!orden) return;
    await this.ejecutar(async () => {
      for (const item of this.activos()) {
        await this.ordenes.anularItem(orden.id, item.id, this.motivo);
      }
      await this.ordenes.anularOrden(orden.id);
      this.cancelando.set(false);
      this.cerrar.emit();
    });
  }

  alCambiarTicket(ticket: Ticket | null): void {
    this.ticket.set(ticket);
    this.cambio.emit();
  }

  private async ejecutar(accion: () => Promise<unknown>): Promise<void> {
    this.trabajando.set(true);
    this.error.set(null);
    try {
      await accion();
      this.cambio.emit();
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.trabajando.set(false);
    }
  }
}
