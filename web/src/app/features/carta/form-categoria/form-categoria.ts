import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Categoria, TipoCategoria } from '../../../core/models/producto.model';
import { CartaService } from '../../../core/services/carta.service';
import { mensajeError } from '../../../core/utils/mensaje-error';

// Ventana para crear o editar una categoría de la carta (solo el dueño).
// Las categorías no se borran: se ocultan con "Mostrar en la carta".
@Component({
  selector: 'app-form-categoria',
  imports: [FormsModule],
  templateUrl: './form-categoria.html',
  styleUrl: './form-categoria.css',
})
export class FormCategoria implements OnInit {
  private readonly carta = inject(CartaService);

  readonly categoria = input<Categoria | null>(null); // null = categoría nueva
  readonly guardada = output<Categoria>();
  readonly cerrar = output<void>();

  // Campos del formulario
  protected nombre = '';
  protected tipo: TipoCategoria = 'COMIDA';
  protected orden = 1;
  protected activa = true;

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const c = this.categoria();
    if (c) {
      // Editar: se completan los campos
      this.nombre = c.nombre;
      this.tipo = c.tipo;
      this.orden = c.orden;
      this.activa = c.activa;
    } else {
      // Nueva: se propone ponerla al final de la carta
      const ordenes = this.carta.todasLasCategorias().map((x) => x.orden);
      this.orden = ordenes.length ? Math.max(...ordenes) + 1 : 1;
    }
  }

  protected valido(): boolean {
    return !!this.nombre.trim() && this.orden >= 0;
  }

  async guardar(): Promise<void> {
    if (!this.valido()) return;
    this.guardando.set(true);
    this.error.set(null);
    const datos = {
      nombre: this.nombre.trim(),
      tipo: this.tipo,
      orden: Number(this.orden),
      activa: this.activa,
    };
    try {
      const c = this.categoria();
      this.guardada.emit(
        c
          ? await this.carta.actualizarCategoria(c.id, datos)
          : await this.carta.crearCategoria(datos),
      );
    } catch (e) {
      this.error.set(mensajeError(e)); // por ejemplo: "Ya existe una categoría con ese nombre"
    } finally {
      this.guardando.set(false);
    }
  }
}
