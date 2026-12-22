import {
  Component,
  effect,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormaMesa, Mesa } from '../../../core/models/mesa.model';
import { MesasService } from '../../../core/services/mesas.service';
import { imprimirHtml } from '../../../core/utils/imprimir';
import { mensajeError } from '../../../core/utils/mensaje-error';
import { hojaDeQrs } from '../hoja-qr';

// Tamaños rápidos para no escribir ancho y alto a mano
const TAMANIOS = [
  { nombre: 'Chica', ancho: 80, alto: 80 },
  { nombre: 'Normal', ancho: 100, alto: 100 },
  { nombre: 'Grande', ancho: 130, alto: 130 },
  { nombre: 'Larga', ancho: 230, alto: 100 },
];

// Panel de la derecha en "Mesas y QR":
// - Mesa nueva: número, capacidad, zona, forma y tamaño.
// - Mesa existente: lo mismo + su QR (ver, descargar, imprimir, regenerar) + eliminar.
@Component({
  selector: 'app-editar-mesa',
  imports: [FormsModule],
  templateUrl: './editar-mesa.html',
  styleUrl: './editar-mesa.css',
})
export class EditarMesa implements OnDestroy {
  private readonly servicio = inject(MesasService);
  protected readonly tamanios = TAMANIOS;

  readonly mesa = input<Mesa | null>(null); // null = mesa nueva
  readonly zonas = input<string[]>([]);
  readonly zonaInicial = input('Salón');
  readonly numeroSugerido = input(1);
  readonly lugarNuevo = input({ x: 30, y: 30 }); // dónde aparece una mesa nueva

  readonly guardada = output<Mesa>();
  readonly eliminada = output<Mesa>();
  readonly cerrar = output<void>();

  // Campos del formulario
  protected numero = 1;
  protected capacidad = 4;
  protected zona = 'Salón';
  protected forma: FormaMesa = 'CUADRADA';
  protected ancho = 100;
  protected alto = 100;

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  // QR
  protected readonly qrImagen = signal<string | null>(null); // dirección temporal de la imagen
  protected readonly qrUrl = signal<string | null>(null);
  protected readonly confirmarRegenerar = signal(false);
  protected readonly copiado = signal(false);
  private qrBlob: Blob | null = null;

  // Eliminar
  protected readonly confirmarEliminar = signal(false);

  constructor() {
    // Cada vez que se elige otra mesa (o "nueva"), se completan los campos y se carga su QR
    effect(() => {
      const mesa = this.mesa();
      untracked(() => this.completar(mesa));
    });
  }

  ngOnDestroy(): void {
    this.soltarImagen();
  }

  private completar(mesa: Mesa | null): void {
    this.error.set(null);
    this.confirmarRegenerar.set(false);
    this.confirmarEliminar.set(false);
    if (mesa) {
      this.numero = mesa.numero;
      this.capacidad = mesa.capacidad;
      this.zona = mesa.zona;
      this.forma = mesa.forma;
      this.ancho = mesa.ancho;
      this.alto = mesa.alto;
      this.cargarQr(mesa.id);
    } else {
      this.numero = this.numeroSugerido();
      this.capacidad = 4;
      this.zona = this.zonaInicial();
      this.forma = 'CUADRADA';
      this.ancho = 100;
      this.alto = 100;
      this.soltarImagen();
    }
  }

  elegirTamanio(t: { ancho: number; alto: number }): void {
    this.ancho = t.ancho;
    this.alto = t.alto;
  }

  protected valido(): boolean {
    return (
      this.numero >= 1 &&
      this.capacidad >= 1 &&
      this.capacidad <= 30 &&
      !!this.zona.trim() &&
      this.ancho >= 40 &&
      this.alto >= 40
    );
  }

  async guardar(): Promise<void> {
    if (!this.valido()) return;
    this.guardando.set(true);
    this.error.set(null);
    const datos = {
      numero: Number(this.numero),
      capacidad: Number(this.capacidad),
      zona: this.zona.trim(),
      forma: this.forma,
      ancho: Math.round(Number(this.ancho)),
      alto: Math.round(Number(this.alto)),
    };
    try {
      const mesa = this.mesa();
      if (mesa) {
        this.guardada.emit(await this.servicio.actualizar(mesa.id, datos));
      } else {
        // Una mesa nueva aparece en un lugar libre del plano
        const { x, y } = this.lugarNuevo();
        this.guardada.emit(await this.servicio.crear({ ...datos, posX: x, posY: y }));
      }
    } catch (e) {
      this.error.set(mensajeError(e)); // por ejemplo: "Ya existe la mesa 4"
    } finally {
      this.guardando.set(false);
    }
  }

  async eliminar(): Promise<void> {
    const mesa = this.mesa();
    if (!mesa) return;
    this.guardando.set(true);
    this.error.set(null);
    try {
      await this.servicio.eliminar(mesa.id);
      this.eliminada.emit(mesa);
    } catch (e) {
      this.confirmarEliminar.set(false);
      this.error.set(mensajeError(e)); // por ejemplo: "La mesa 4 está ocupada..."
    } finally {
      this.guardando.set(false);
    }
  }

  // ---------- QR ----------

  private async cargarQr(id: number): Promise<void> {
    this.soltarImagen();
    try {
      const [imagen, url] = await Promise.all([
        this.servicio.imagenQr(id),
        this.servicio.urlCarta(id),
      ]);
      if (this.mesa()?.id !== id) return; // mientras cargaba se eligió otra mesa
      this.qrBlob = imagen;
      this.qrImagen.set(URL.createObjectURL(imagen));
      this.qrUrl.set(url);
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }

  // Libera la memoria de la imagen anterior
  private soltarImagen(): void {
    const actual = this.qrImagen();
    if (actual) URL.revokeObjectURL(actual);
    this.qrImagen.set(null);
    this.qrUrl.set(null);
    this.qrBlob = null;
  }

  async imprimirQr(): Promise<void> {
    const mesa = this.mesa();
    if (!mesa || !this.qrBlob) return;
    imprimirHtml(await hojaDeQrs([{ numero: mesa.numero, zona: mesa.zona, imagen: this.qrBlob }]));
  }

  async copiarUrl(): Promise<void> {
    const url = this.qrUrl();
    if (!url) return;
    await navigator.clipboard.writeText(url);
    this.copiado.set(true);
    setTimeout(() => this.copiado.set(false), 2000);
  }

  async regenerar(): Promise<void> {
    const mesa = this.mesa();
    if (!mesa) return;
    this.confirmarRegenerar.set(false);
    try {
      await this.servicio.regenerarQr(mesa.id);
      await this.cargarQr(mesa.id);
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }
}
