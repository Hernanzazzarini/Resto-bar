import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { CartaPublica as Carta, ProductoPublico } from '../../core/models/carta-publica.model';
import { CartaPublicaService } from '../../core/services/carta-publica.service';
import { PrecioPipe } from '../../core/utils/precio.pipe';

// Pasa a minúsculas y saca los acentos: "Café" -> "cafe" (para buscar sin importar tildes)
const normalizar = (texto: string) =>
  texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Pantalla que ve el CLIENTE al escanear el QR de su mesa (en el celular).
// - Es pública: no hay login ni menú del sistema.
// - Solo muestra la carta: para pedir, el cliente llama al mozo.
@Component({
  selector: 'app-carta-publica',
  imports: [PrecioPipe],
  templateUrl: './carta-publica.html',
  styleUrl: './carta-publica.css',
})
export class CartaPublica implements OnInit {
  private readonly servicio = inject(CartaPublicaService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly titulo = inject(Title);

  protected readonly carta = signal<Carta | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<'qr-invalido' | 'sin-conexion' | null>(null);
  protected readonly busqueda = signal('');
  protected readonly categoriaActiva = signal(0);
  protected readonly fotoAmpliada = signal<ProductoPublico | null>(null);

  // Las categorías con sus productos, filtradas por lo que se escribió en el buscador.
  // Se guarda la posición original (indice) para los botones de arriba.
  protected readonly categorias = computed(() => {
    const texto = normalizar(this.busqueda().trim());
    return (this.carta()?.categorias ?? [])
      .map((categoria, indice) => ({
        ...categoria,
        indice,
        productos: categoria.productos.filter(
          (p) => !texto || normalizar(`${p.nombre} ${p.descripcion ?? ''}`).includes(texto),
        ),
      }))
      .filter((c) => c.productos.length > 0);
  });

  ngOnInit(): void {
    this.cargar();
  }

  async cargar(): Promise<void> {
    // El código viene en la dirección: /carta/<qrToken>
    const qrToken = this.ruta.snapshot.paramMap.get('qrToken') ?? '';
    this.cargando.set(true);
    this.error.set(null);
    try {
      const carta = await this.servicio.deMesa(qrToken);
      this.carta.set(carta);
      // El título de la pestaña: "Carta · Mesa 4 · Resto Bar"
      this.titulo.setTitle(`Carta · Mesa ${carta.mesa.numero} · ${carta.local.nombre}`);
    } catch (e) {
      // 404 = el QR no existe (o es de una mesa eliminada / un QR viejo)
      const status = e instanceof HttpErrorResponse ? e.status : 0;
      this.error.set(status === 404 ? 'qr-invalido' : 'sin-conexion');
    } finally {
      this.cargando.set(false);
    }
  }

  // Al tocar una categoría de arriba, baja hasta esa sección
  irA(indice: number): void {
    this.categoriaActiva.set(indice);
    document
      .getElementById(`categoria-${indice}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
