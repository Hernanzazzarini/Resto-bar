import { Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Orden } from '../../../core/models/orden.model';
import { Producto } from '../../../core/models/producto.model';
import { CartaService } from '../../../core/services/carta.service';
import { ParaLlevarService } from '../../../core/services/para-llevar.service';
import { TurnoService } from '../../../core/services/turno.service';
import { hoyArgentina } from '../../../core/utils/fechas';
import { mensajeError } from '../../../core/utils/mensaje-error';
import { PrecioPipe } from '../../../core/utils/precio.pipe';
import { BuscadorProductos } from '../../salon/buscador-productos/buscador-productos';

// Un renglón del pedido que se está armando (todavía no está en la API)
interface Renglon {
  producto: Producto;
  cantidad: number;
  notas: string;
}

// "Ahora + 30 minutos", redondeado a 5 minutos: "21:35"
function horaSugerida(): string {
  const d = new Date(Date.now() + 30 * 60_000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5);
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// Formulario para cargar un pedido que llegó por WhatsApp:
// quién es, a qué hora retira y qué pidió. Al guardarlo, las comidas van solas a la cocina.
@Component({
  selector: 'app-nuevo-pedido',
  imports: [FormsModule, PrecioPipe, BuscadorProductos],
  templateUrl: './nuevo-pedido.html',
  styleUrl: './nuevo-pedido.css',
})
export class NuevoPedidoForm {
  private readonly paraLlevar = inject(ParaLlevarService);
  protected readonly turno = inject(TurnoService);

  readonly creado = output<Orden>();
  readonly cerrar = output<void>();

  // Datos del cliente
  protected nombre = '';
  protected apellido = '';
  protected telefono = '';
  protected hora = horaSugerida();

  protected readonly renglones = signal<Renglon[]>([]);
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly total = computed(() =>
    this.renglones().reduce((s, r) => s + r.producto.precio * r.cantidad, 0),
  );

  constructor() {
    inject(CartaService).cargar(); // la carta actualizada (precios, agotados)
  }

  // Tocar un producto del buscador: si ya está (sin nota), suma 1
  agregar(producto: Producto): void {
    this.renglones.update((lista) => {
      const igual = lista.find((r) => r.producto.id === producto.id && !r.notas);
      return igual
        ? lista.map((r) => (r === igual ? { ...r, cantidad: Math.min(99, r.cantidad + 1) } : r))
        : [...lista, { producto, cantidad: 1, notas: '' }];
    });
  }

  cambiarCantidad(renglon: Renglon, delta: number): void {
    const cantidad = renglon.cantidad + delta;
    this.renglones.update((lista) =>
      cantidad < 1
        ? lista.filter((r) => r !== renglon) // en 0 se saca del pedido
        : lista.map((r) => (r === renglon ? { ...r, cantidad: Math.min(99, cantidad) } : r)),
    );
  }

  cambiarNota(renglon: Renglon, notas: string): void {
    this.renglones.update((lista) => lista.map((r) => (r === renglon ? { ...r, notas } : r)));
  }

  // ¿La hora elegida ya pasó? (solo avisa, no impide guardar)
  protected horaPasada(): boolean {
    return !!this.hora && new Date(this.horaRetiro()).getTime() < Date.now();
  }

  protected valido(): boolean {
    return (
      !!this.nombre.trim() && !!this.apellido.trim() && !!this.hora && this.renglones().length > 0
    );
  }

  async guardar(): Promise<void> {
    if (!this.valido()) return;
    this.guardando.set(true);
    this.error.set(null);
    try {
      const orden = await this.paraLlevar.crear({
        nombre: this.nombre.trim(),
        apellido: this.apellido.trim(),
        telefono: this.telefono.trim() || undefined,
        horaRetiro: this.horaRetiro(),
        items: this.renglones().map((r) => ({
          productoId: r.producto.id,
          cantidad: r.cantidad,
          notas: r.notas.trim() || undefined,
        })),
      });
      this.creado.emit(orden);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.guardando.set(false);
    }
  }

  // "21:30" -> "2026-12-13T21:30:00-03:00" (hoy, hora argentina)
  private horaRetiro(): string {
    return `${hoyArgentina()}T${this.hora}:00-03:00`;
  }
}
