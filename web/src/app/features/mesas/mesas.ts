import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Mesa, PosicionMesa } from '../../core/models/mesa.model';
import { MesasService } from '../../core/services/mesas.service';
import { imprimirHtml } from '../../core/utils/imprimir';
import { mensajeError } from '../../core/utils/mensaje-error';
import { EditarMesa } from './editar-mesa/editar-mesa';
import { hojaDeQrs } from './hoja-qr';

const CUADRICULA = 10; // al soltar una mesa, se acomoda de a 10 px (queda prolijo)
const ANCHO_PLANO = 720;

type Lugar = { x: number; y: number };

// Datos de la mesa que se está arrastrando
interface Arrastre {
  id: number;
  inicioX: number; // dónde estaba el puntero al empezar
  inicioY: number;
  mesaX: number; // dónde estaba la mesa al empezar
  mesaY: number;
  movido: boolean; // false = fue un toque (abre el panel), true = se arrastró
}

// Pantalla "Mesas y QR" (solo el dueño):
// - Croquis editable: se arrastran las mesas y se guardan las posiciones.
// - Panel para crear, editar y eliminar mesas.
// - QR de cada mesa para descargar o imprimir.
@Component({
  selector: 'app-mesas',
  imports: [EditarMesa],
  templateUrl: './mesas.html',
  styleUrl: './mesas.css',
})
export class Mesas implements OnInit {
  private readonly servicio = inject(MesasService);

  protected readonly mesas = signal<Mesa[]>([]);
  protected readonly zona = signal('Salón');
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly imprimiendo = signal(false);

  // Panel de la derecha: una mesa elegida, "nueva" o cerrado (null)
  protected readonly panel = signal<number | 'nueva' | null>(null);

  // Mesas que se arrastraron y todavía no se guardaron: id -> lugar nuevo
  protected readonly movidas = signal(new Map<number, Lugar>());
  private arrastre: Arrastre | null = null;

  // ---------- Valores calculados ----------

  // Las zonas que existen (siempre hay al menos una)
  protected readonly zonas = computed(() => {
    const zonas = [...new Set(this.mesas().map((m) => m.zona))];
    return zonas.length ? zonas : ['Salón'];
  });

  // Dónde se dibuja cada mesa: lo arrastrado, lo guardado,
  // o un lugar automático para las mesas que nunca se ubicaron (posición 0,0)
  private readonly lugares = computed(() => {
    const lugares = new Map<number, Lugar>();
    for (const zona of this.zonas()) {
      const deLaZona = this.mesas().filter((m) => m.zona === zona);
      for (const [id, lugar] of ubicar(deLaZona)) lugares.set(id, lugar);
    }
    for (const [id, lugar] of this.movidas()) lugares.set(id, lugar);
    return lugares;
  });

  protected readonly mesasEnPlano = computed(() =>
    this.mesas()
      .filter((m) => m.zona === this.zona())
      .map((m) => ({ ...m, ...this.lugares().get(m.id)! })),
  );

  // Las mesas cuyo lugar en pantalla es distinto al guardado (para el botón "Guardar")
  protected readonly pendientes = computed<PosicionMesa[]>(() =>
    this.mesas()
      .map((m) => ({ mesa: m, lugar: this.lugares().get(m.id)! }))
      .filter(({ mesa, lugar }) => lugar.x !== mesa.posX || lugar.y !== mesa.posY)
      .map(({ mesa, lugar }) => ({ id: mesa.id, posX: lugar.x, posY: lugar.y })),
  );

  // El plano crece si hay mesas más allá de 720 x 540
  protected readonly tamanoPlano = computed(() => {
    const mesas = this.mesasEnPlano();
    return {
      ancho: Math.max(ANCHO_PLANO, ...mesas.map((m) => m.x + m.ancho + 30)),
      alto: Math.max(540, ...mesas.map((m) => m.y + m.alto + 30)),
    };
  });

  protected readonly mesaElegida = computed(() => {
    const p = this.panel();
    return typeof p === 'number' ? (this.mesas().find((m) => m.id === p) ?? null) : null;
  });

  // Para una mesa nueva: el número siguiente al más alto y un lugar libre en el plano
  protected readonly numeroSugerido = computed(
    () => Math.max(0, ...this.mesas().map((m) => m.numero)) + 1,
  );
  protected readonly lugarNuevo = computed(() => lugarLibre(this.mesasEnPlano(), 100, 100));

  // ---------- Carga ----------

  ngOnInit(): void {
    this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      this.mesas.set(await this.servicio.listar());
      if (!this.zonas().includes(this.zona())) this.zona.set(this.zonas()[0]);
      this.error.set(null);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  // ---------- Arrastrar mesas ----------
  // Se usan "pointer events": funcionan igual con mouse, dedo o lápiz.

  alPresionar(evento: PointerEvent, mesa: Mesa & Lugar): void {
    // "Captura" el puntero: los movimientos siguen llegando a esta mesa
    // aunque el mouse se salga de ella
    (evento.currentTarget as HTMLElement).setPointerCapture(evento.pointerId);
    this.arrastre = {
      id: mesa.id,
      inicioX: evento.clientX,
      inicioY: evento.clientY,
      mesaX: mesa.x,
      mesaY: mesa.y,
      movido: false,
    };
  }

  alMover(evento: PointerEvent): void {
    const a = this.arrastre;
    if (!a) return;
    const dx = evento.clientX - a.inicioX;
    const dy = evento.clientY - a.inicioY;
    if (!a.movido && Math.abs(dx) + Math.abs(dy) < 5) return; // un temblor no es arrastrar
    a.movido = true;

    const x = Math.max(0, redondear(a.mesaX + dx));
    const y = Math.max(0, redondear(a.mesaY + dy));
    this.movidas.update((mapa) => new Map(mapa).set(a.id, { x, y }));
  }

  alSoltar(): void {
    const a = this.arrastre;
    this.arrastre = null;
    if (a && !a.movido) this.panel.set(a.id); // fue un toque: se abre el panel
  }

  async guardarPosiciones(): Promise<void> {
    this.guardando.set(true);
    this.error.set(null);
    try {
      this.mesas.set(await this.servicio.guardarPosiciones(this.pendientes()));
      this.movidas.set(new Map());
      this.mostrarAviso('Croquis guardado.');
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.guardando.set(false);
    }
  }

  descartarCambios(): void {
    this.movidas.set(new Map());
  }

  // ---------- Panel ----------

  async alGuardarMesa(mesa: Mesa): Promise<void> {
    await this.cargar();
    this.zona.set(mesa.zona); // si se cambió de zona, se va a esa zona
    this.panel.set(mesa.id);
    this.mostrarAviso(`Mesa ${mesa.numero} guardada.`);
  }

  async alEliminarMesa(mesa: Mesa): Promise<void> {
    this.panel.set(null);
    this.movidas.update((mapa) => {
      const nuevo = new Map(mapa);
      nuevo.delete(mesa.id);
      return nuevo;
    });
    await this.cargar();
    this.mostrarAviso(`Mesa ${mesa.numero} eliminada.`);
  }

  // ---------- Imprimir todos los QR ----------

  async imprimirTodos(): Promise<void> {
    this.imprimiendo.set(true);
    this.error.set(null);
    try {
      const mesas = [...this.mesas()].sort((a, b) => a.numero - b.numero);
      const imagenes = await Promise.all(mesas.map((m) => this.servicio.imagenQr(m.id)));
      const html = await hojaDeQrs(
        mesas.map((m, i) => ({ numero: m.numero, zona: m.zona, imagen: imagenes[i] })),
      );
      imprimirHtml(html);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.imprimiendo.set(false);
    }
  }

  private mostrarAviso(texto: string): void {
    this.aviso.set(texto);
    setTimeout(() => {
      if (this.aviso() === texto) this.aviso.set(null);
    }, 4000);
  }
}

// ---------- Ayudantes ----------

const redondear = (valor: number) => Math.round(valor / CUADRICULA) * CUADRICULA;

// Las mesas que todavía no tienen lugar (posición 0,0) se acomodan solas en filas,
// debajo de las demás (igual que en el Salón)
function ubicar(mesas: Mesa[]): Map<number, Lugar> {
  const lugares = new Map<number, Lugar>();
  const conLugar = mesas.filter((m) => m.posX !== 0 || m.posY !== 0);
  for (const m of conLugar) lugares.set(m.id, { x: m.posX, y: m.posY });

  let y = conLugar.length ? Math.max(...conLugar.map((m) => m.posY + m.alto)) + 30 : 30;
  let x = 30;
  for (const m of mesas.filter((m) => m.posX === 0 && m.posY === 0)) {
    if (x + m.ancho > ANCHO_PLANO - 30) {
      x = 30;
      y += 130;
    }
    lugares.set(m.id, { x, y });
    x += m.ancho + 30;
  }
  return lugares;
}

// Busca el primer lugar del plano donde entra una mesa sin pisar a las otras
function lugarLibre(mesas: (Mesa & Lugar)[], ancho: number, alto: number): Lugar {
  const separacion = 20;
  for (let y = 30; y < 3000; y += 20) {
    for (let x = 30; x + ancho <= ANCHO_PLANO - 30; x += 20) {
      const choca = mesas.some(
        (m) =>
          x < m.x + m.ancho + separacion &&
          x + ancho + separacion > m.x &&
          y < m.y + m.alto + separacion &&
          y + alto + separacion > m.y,
      );
      if (!choca) return { x, y };
    }
  }
  return { x: 30, y: 30 };
}
