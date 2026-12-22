import { Component, computed, inject, output, signal } from '@angular/core';
import { Producto } from '../../../core/models/producto.model';
import { CartaService } from '../../../core/services/carta.service';
import { PrecioPipe } from '../../../core/utils/precio.pipe';

// Buscador de la carta: se escribe parte del nombre o se elige una categoría,
// y al tocar un producto avisa con "elegir".
@Component({
  selector: 'app-buscador-productos',
  imports: [PrecioPipe],
  templateUrl: './buscador-productos.html',
  styleUrl: './buscador-productos.css',
})
export class BuscadorProductos {
  protected readonly carta = inject(CartaService);

  readonly elegir = output<Producto>();

  protected readonly texto = signal('');
  protected readonly categoriaId = signal<number | null>(null); // null = todas

  // Lo que se muestra: filtrado por texto (sin importar tildes ni mayúsculas) y por categoría
  protected readonly resultados = computed(() => {
    const buscado = normalizar(this.texto());
    const categoria = this.categoriaId();
    return this.carta
      .productos()
      .filter((p) => categoria === null || p.categoriaId === categoria)
      .filter((p) => !buscado || normalizar(p.nombre).includes(buscado))
      .slice(0, 8);
  });

  // Al apretar Enter se agrega el primer resultado disponible
  protected elegirPrimero(): void {
    const primero = this.resultados().find((p) => p.disponible);
    if (primero) this.seleccionar(primero);
  }

  protected seleccionar(producto: Producto): void {
    if (!producto.disponible) return;
    this.elegir.emit(producto);
    this.texto.set('');
  }
}

// "Café con leche" -> "cafe con leche" (para buscar sin tildes)
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
