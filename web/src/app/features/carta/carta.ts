import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { Categoria, Producto } from '../../core/models/producto.model';
import { CartaService } from '../../core/services/carta.service';
import { mensajeError } from '../../core/utils/mensaje-error';
import { PrecioPipe } from '../../core/utils/precio.pipe';
import { FormCategoria } from './form-categoria/form-categoria';
import { FormProducto } from './form-producto/form-producto';

// Qué filtro está elegido arriba: todas, una categoría o solo los agotados
type Filtro = 'todas' | 'agotados' | number;

// Un grupo de la lista: una categoría con sus productos
interface Grupo {
  categoria: Categoria;
  productos: Producto[];
}

// Pasa a minúsculas y saca los acentos: "Café" -> "cafe" (para buscar sin importar tildes)
const normalizar = (texto: string) =>
  texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Pantalla "Carta y precios".
// - Dueño: crea y edita categorías y productos (nombre, precio, foto, etc.).
// - Encargado: solo marca productos como agotados o disponibles.
@Component({
  selector: 'app-carta',
  imports: [PrecioPipe, FormCategoria, FormProducto],
  templateUrl: './carta.html',
  styleUrl: './carta.css',
})
export class Carta implements OnInit {
  protected readonly carta = inject(CartaService);
  protected readonly esDueno = inject(AuthService).tieneRol('DUENO');

  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busqueda = signal('');
  protected readonly filtro = signal<Filtro>('todas');
  protected readonly aviso = signal<string | null>(null);

  // Ventanas abiertas
  protected readonly formCategoria = signal<{ categoria: Categoria | null } | null>(null);
  protected readonly formProducto = signal<{ producto: Producto | null } | null>(null);

  // ---------- Valores calculados ----------

  // Cuántos productos tiene cada categoría (para los botones de filtro)
  protected readonly cantidades = computed(() => {
    const mapa = new Map<number, number>();
    for (const p of this.carta.productos())
      mapa.set(p.categoriaId, (mapa.get(p.categoriaId) ?? 0) + 1);
    return mapa;
  });

  protected readonly agotados = computed(
    () => this.carta.productos().filter((p) => !p.disponible).length,
  );

  // La lista que se muestra: productos filtrados y agrupados por categoría
  protected readonly grupos = computed<Grupo[]>(() => {
    const texto = normalizar(this.busqueda().trim());
    const filtro = this.filtro();

    const productos = this.carta.productos().filter((p) => {
      if (filtro === 'agotados' && p.disponible) return false;
      if (typeof filtro === 'number' && p.categoriaId !== filtro) return false;
      if (texto && !normalizar(`${p.nombre} ${p.descripcion ?? ''}`).includes(texto)) return false;
      return true;
    });

    // Sin búsqueda ni filtro se muestran todas las categorías, también las vacías
    const mostrarVacias = !texto && filtro === 'todas';

    return [...this.carta.todasLasCategorias()]
      .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre))
      .map((categoria) => ({
        categoria,
        productos: productos.filter((p) => p.categoriaId === categoria.id),
      }))
      .filter(
        (g) => g.productos.length > 0 || mostrarVacias || (filtro === g.categoria.id && !texto),
      );
  });

  // ---------- Carga ----------

  ngOnInit(): void {
    this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      await Promise.all([this.carta.cargar(), this.carta.cargarCategorias()]);
      this.error.set(null);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  // ---------- Acciones ----------

  // Interruptor "Disponible / Agotado" (dueño y encargado)
  async cambiarDisponibilidad(producto: Producto): Promise<void> {
    this.error.set(null);
    try {
      await this.carta.cambiarDisponibilidad(producto, !producto.disponible);
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }

  alGuardarCategoria(categoria: Categoria): void {
    this.formCategoria.set(null);
    this.mostrarAviso(`Categoría "${categoria.nombre}" guardada.`);
  }

  alGuardarProducto(producto: Producto): void {
    this.formProducto.set(null);
    this.mostrarAviso(`"${producto.nombre}" guardado.`);
  }

  // El cartel verde se va solo a los 4 segundos
  private mostrarAviso(texto: string): void {
    this.aviso.set(texto);
    setTimeout(() => {
      if (this.aviso() === texto) this.aviso.set(null);
    }, 4000);
  }

  // La categoría que se está mirando (para proponerla al crear un producto)
  protected categoriaFiltrada(): number | null {
    const f = this.filtro();
    return typeof f === 'number' ? f : null;
  }
}
