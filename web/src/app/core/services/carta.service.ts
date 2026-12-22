import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Categoria, DatosCategoria, DatosProducto, Producto } from '../models/producto.model';

// La carta (productos y categorías).
// - El Salón y Para llevar la usan para cargar pedidos.
// - La pantalla "Carta y precios" la usa para editarla.
// Como el servicio es uno solo para toda la app, cuando se edita un precio
// el buscador del salón ya ve el precio nuevo.
@Injectable({ providedIn: 'root' })
export class CartaService {
  private readonly http = inject(HttpClient);

  readonly productos = signal<Producto[]>([]);

  // Todas las categorías, también las ocultas y las que no tienen productos
  // (solo se llenan al entrar a "Carta y precios")
  readonly todasLasCategorias = signal<Categoria[]>([]);

  // Las categorías que tienen productos, ordenadas como en la carta (para el buscador)
  readonly categorias = computed(() => {
    const mapa = new Map<number, Categoria>();
    for (const p of this.productos()) mapa.set(p.categoria.id, p.categoria);
    return [...mapa.values()].sort((a, b) => a.orden - b.orden);
  });

  // GET /api/productos (incluye los agotados, para mostrarlos deshabilitados)
  async cargar(): Promise<void> {
    this.productos.set(await firstValueFrom(this.http.get<Producto[]>('/api/productos')));
  }

  // GET /api/categorias
  async cargarCategorias(): Promise<void> {
    this.todasLasCategorias.set(
      await firstValueFrom(this.http.get<Categoria[]>('/api/categorias')),
    );
  }

  porId(id: number): Producto | undefined {
    return this.productos().find((p) => p.id === id);
  }

  // ---------- Categorías (solo el dueño) ----------

  async crearCategoria(datos: DatosCategoria): Promise<Categoria> {
    const categoria = await firstValueFrom(this.http.post<Categoria>('/api/categorias', datos));
    await this.cargarCategorias();
    return categoria;
  }

  async actualizarCategoria(id: number, datos: Partial<DatosCategoria>): Promise<Categoria> {
    const categoria = await firstValueFrom(
      this.http.patch<Categoria>(`/api/categorias/${id}`, datos),
    );
    // Se recargan las dos cosas porque cada producto trae su categoría adentro
    await Promise.all([this.cargarCategorias(), this.cargar()]);
    return categoria;
  }

  // ---------- Productos ----------

  // Solo el dueño
  async crearProducto(datos: DatosProducto): Promise<Producto> {
    const producto = await firstValueFrom(this.http.post<Producto>('/api/productos', datos));
    await this.cargar();
    return producto;
  }

  // Solo el dueño
  async actualizarProducto(id: number, datos: Partial<DatosProducto>): Promise<Producto> {
    const producto = await firstValueFrom(this.http.patch<Producto>(`/api/productos/${id}`, datos));
    await this.cargar();
    return producto;
  }

  // "Se acabó" / "hay de nuevo": dueño y encargado.
  // Cambia la lista al instante y, si la API falla, la deja como estaba.
  async cambiarDisponibilidad(producto: Producto, disponible: boolean): Promise<void> {
    const marcar = (valor: boolean) =>
      this.productos.update((lista) =>
        lista.map((p) => (p.id === producto.id ? { ...p, disponible: valor } : p)),
      );
    marcar(disponible);
    try {
      await firstValueFrom(
        this.http.patch<Producto>(`/api/productos/${producto.id}/disponible`, { disponible }),
      );
    } catch (e) {
      marcar(!disponible);
      throw e;
    }
  }
  // ---------- Fotos (solo el dueño) ----------

  // Sube o reemplaza la foto. El archivo viaja como formulario (multipart/form-data)
  // en el campo "imagen", que es el nombre que espera la API.
  async subirImagen(id: number, archivo: File): Promise<Producto> {
    const formulario = new FormData();
    formulario.append('imagen', archivo);
    const producto = await firstValueFrom(
      this.http.post<Producto>(`/api/productos/${id}/imagen`, formulario),
    );
    await this.cargar();
    return producto;
  }

  // Deja el producto sin foto
  async quitarImagen(id: number): Promise<Producto> {
    const producto = await firstValueFrom(
      this.http.delete<Producto>(`/api/productos/${id}/imagen`),
    );
    await this.cargar();
    return producto;
  }
}
