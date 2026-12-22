import {
  Component,
  computed,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Producto } from '../../../core/models/producto.model';
import { CartaService } from '../../../core/services/carta.service';
import { mensajeError } from '../../../core/utils/mensaje-error';

const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANIO_MAXIMO = 3 * 1024 * 1024; // 3 MB (lo mismo que exige la API)

// Ventana para crear o editar un producto de la carta (solo el dueño).
// La foto se elige desde la compu y se sube DESPUÉS de guardar el producto,
// porque la API necesita el id del producto para guardarla.
@Component({
  selector: 'app-form-producto',
  imports: [FormsModule],
  templateUrl: './form-producto.html',
  styleUrl: './form-producto.css',
})
export class FormProducto implements OnInit, OnDestroy {
  protected readonly carta = inject(CartaService);

  readonly producto = input<Producto | null>(null); // null = producto nuevo
  readonly categoriaInicial = input<number | null>(null); // la categoría que se está mirando
  readonly guardado = output<Producto>();
  readonly cerrar = output<void>();

  // Campos del formulario
  protected nombre = '';
  protected descripcion = '';
  protected precio: number | null = null;
  protected readonly categoriaId = signal<number | null>(null);
  protected disponible = true;
  protected vaACocina = true;

  // Foto
  protected readonly vistaPrevia = signal<string | null>(null); // lo que se muestra en el cuadro
  protected readonly fotoRota = signal(false); // la dirección guardada no es una imagen
  protected readonly errorFoto = signal<string | null>(null);
  private archivo: File | null = null; // foto nueva elegida (todavía sin subir)
  private quitarFoto = false; // se tocó "Quitar foto"
  private urlTemporal: string | null = null; // dirección temporal de la foto elegida

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  // Si el producto ya se creó pero falló la foto, al reintentar se edita (no se crea otro)
  private idCreado: number | null = null;

  // La categoría elegida (para saber si es comida o bebida)
  protected readonly categoria = computed(() =>
    this.carta.todasLasCategorias().find((c) => c.id === this.categoriaId()),
  );

  ngOnInit(): void {
    const p = this.producto();
    if (p) {
      // Editar: se completan los campos con el producto
      this.nombre = p.nombre;
      this.descripcion = p.descripcion ?? '';
      this.precio = p.precio;
      this.categoriaId.set(p.categoriaId);
      this.disponible = p.disponible;
      this.vaACocina = p.vaACocina;
      this.vistaPrevia.set(p.imagenUrl);
    } else {
      // Nuevo: se propone la categoría que se estaba mirando (o la primera)
      const id = this.categoriaInicial() ?? this.carta.todasLasCategorias()[0]?.id ?? null;
      this.elegirCategoria(id);
    }
  }

  // Al cerrar la ventana se libera la memoria de la foto elegida
  ngOnDestroy(): void {
    if (this.urlTemporal) URL.revokeObjectURL(this.urlTemporal);
  }

  // Al cambiar de categoría en un producto NUEVO, se propone:
  // comida -> va a cocina, bebida -> no va a cocina (después se puede cambiar)
  elegirCategoria(id: number | null): void {
    this.categoriaId.set(id);
    if (!this.producto()) this.vaACocina = this.categoria()?.tipo !== 'BEBIDA';
  }

  // ---------- Foto ----------

  // Se eligió un archivo en "Elegir foto"
  elegirFoto(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;

    // Se revisa antes de subir, para avisar enseguida (la API igual lo vuelve a revisar)
    if (!TIPOS_FOTO.includes(archivo.type)) {
      this.errorFoto.set('La foto debe ser JPG, PNG o WEBP.');
      return;
    }
    if (archivo.size > TAMANIO_MAXIMO) {
      this.errorFoto.set('La foto no puede pesar más de 3 MB.');
      return;
    }

    // URL.createObjectURL crea una dirección temporal para ver la foto sin subirla
    if (this.urlTemporal) URL.revokeObjectURL(this.urlTemporal);
    this.urlTemporal = URL.createObjectURL(archivo);
    this.archivo = archivo;
    this.quitarFoto = false;
    this.errorFoto.set(null);
    this.fotoRota.set(false);
    this.vistaPrevia.set(this.urlTemporal);
  }

  quitar(): void {
    this.archivo = null;
    this.quitarFoto = true;
    this.errorFoto.set(null);
    this.fotoRota.set(false);
    this.vistaPrevia.set(null);
  }

  // ---------- Guardar ----------

  protected valido(): boolean {
    return (
      !!this.nombre.trim() &&
      this.precio !== null &&
      this.precio >= 0 &&
      this.categoriaId() !== null
    );
  }

  async guardar(): Promise<void> {
    if (!this.valido()) return;
    this.guardando.set(true);
    this.error.set(null);
    const datos = {
      nombre: this.nombre.trim(),
      descripcion: this.descripcion.trim() || undefined,
      precio: Math.round(Number(this.precio) * 100) / 100, // máximo 2 decimales
      categoriaId: this.categoriaId()!,
      disponible: this.disponible,
      vaACocina: this.vaACocina,
    };
    try {
      // 1) Se guardan los datos del producto
      const id = this.producto()?.id ?? this.idCreado;
      let producto = id
        ? await this.carta.actualizarProducto(id, datos)
        : await this.carta.crearProducto(datos);
      this.idCreado = producto.id;

      // 2) Después, la foto (ya se sabe el id del producto)
      if (this.archivo) {
        producto = await this.carta.subirImagen(producto.id, this.archivo);
      } else if (this.quitarFoto && producto.imagenUrl) {
        producto = await this.carta.quitarImagen(producto.id);
      }
      this.guardado.emit(producto);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.guardando.set(false);
    }
  }
}
