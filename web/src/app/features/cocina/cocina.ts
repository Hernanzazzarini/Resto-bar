import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../core/auth/auth.service';
import { Comanda, EstadoComanda } from '../../core/models/comanda.model';
import { CocinaService } from '../../core/services/cocina.service';
import { OrdenesService } from '../../core/services/ordenes.service';
import { EVENTOS, TiempoRealService } from '../../core/tiempo-real/tiempo-real.service';
import { mensajeError } from '../../core/utils/mensaje-error';
import { activarSonido, sonar, sonidoActivo } from '../../core/utils/sonido';

// Las 3 columnas de la pantalla, en orden
const COLUMNAS: { estado: EstadoComanda; titulo: string; boton: string }[] = [
  { estado: 'PENDIENTE', titulo: 'Nuevos', boton: 'Empezar' },
  { estado: 'EN_PREPARACION', titulo: 'En preparación', boton: 'Listo' },
  { estado: 'LISTA', titulo: 'Listos', boton: 'Entregado' },
];

const MINUTOS_TARDE = 15; // a partir de acá la tarjeta se pone roja

@Component({
  selector: 'app-cocina',
  imports: [DatePipe],
  templateUrl: './cocina.html',
  styleUrl: './cocina.css',
})
export class Cocina implements OnInit {
  private readonly cocinaService = inject(CocinaService);
  private readonly ordenesService = inject(OrdenesService);
  private readonly tiempoReal = inject(TiempoRealService);
  private readonly auth = inject(AuthService);

  protected readonly comandas = signal<Comanda[]>([]);
  protected readonly nuevas = signal<Set<number>>(new Set()); // recién llegadas (se resaltan)
  protected readonly trabajando = signal<number | null>(null); // id de la comanda en curso
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly ahora = signal(Date.now());
  protected readonly conSonido = signal(sonidoActivo());

  // El cocinero no marca "Entregado" (lo hace el mozo). Dueño y encargado sí pueden.
  protected readonly puedeEntregar = computed(() => this.auth.tieneRol('DUENO', 'ENCARGADO'));

  // Las comandas repartidas en las 3 columnas, por orden de llegada.
  // Si a una comanda le anularon todos los productos, no se muestra.
  protected readonly columnas = computed(() =>
    COLUMNAS.map((col) => ({
      ...col,
      comandas: this.comandas()
        .filter((c) => c.estado === col.estado && c.items.length > 0)
        .sort((a, b) => a.enviadaEn.localeCompare(b.enviadaEn)),
    })),
  );

  constructor() {
    // El reloj avanza cada 15 segundos (para los minutos de espera y la hora de arriba)
    const reloj = setInterval(() => this.ahora.set(Date.now()), 15_000);
    inject(DestroyRef).onDestroy(() => clearInterval(reloj));

    // Llegó un pedido nuevo: aparece en "Nuevos" con sonido
    this.tiempoReal
      .escuchar<Comanda>(EVENTOS.COMANDA_NUEVA)
      .pipe(takeUntilDestroyed())
      .subscribe((comanda) => {
        this.guardar(comanda);
        this.resaltar(comanda.id);
        sonar('nuevo');
      });

    // Un pedido cambió (otra pantalla lo movió, el mozo lo entregó o anularon un producto)
    this.tiempoReal
      .escuchar<Comanda>(EVENTOS.COMANDA_ESTADO)
      .pipe(takeUntilDestroyed())
      .subscribe((comanda) => this.guardar(comanda));

    // Si se cortó la conexión y volvió, recarga todo
    this.tiempoReal
      .alConectar()
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.cargar());
  }

  ngOnInit(): void {
    this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      this.comandas.set(await this.cocinaService.activas());
      this.error.set(null);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  // Botón de cada tarjeta: Empezar -> Listo -> Entregado
  async avanzar(comanda: Comanda): Promise<void> {
    this.trabajando.set(comanda.id);
    this.error.set(null);
    try {
      const actualizada =
        comanda.estado === 'PENDIENTE'
          ? await this.cocinaService.cambiarEstado(comanda.id, 'EN_PREPARACION')
          : comanda.estado === 'EN_PREPARACION'
            ? await this.cocinaService.cambiarEstado(comanda.id, 'LISTA')
            : await this.ordenesService.entregar(comanda.id);
      this.guardar(actualizada);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.trabajando.set(null);
    }
  }

  async activarSonido(): Promise<void> {
    this.conSonido.set(await activarSonido());
    if (this.conSonido()) sonar('aviso'); // prueba: tiene que sonar un "ding"
  }

  // Minutos de espera: desde que llegó (o desde que quedó lista, en "Listos")
  protected minutos(comanda: Comanda): number {
    const desde = comanda.estado === 'LISTA' ? comanda.listaEn : comanda.enviadaEn;
    return Math.max(
      0,
      Math.floor((this.ahora() - new Date(desde ?? Date.now()).getTime()) / 60_000),
    );
  }

  protected tarde(comanda: Comanda): boolean {
    return comanda.estado !== 'LISTA' && this.minutos(comanda) >= MINUTOS_TARDE;
  }

  // Agrega, actualiza o saca (si ya se entregó) una comanda de la lista
  private guardar(comanda: Comanda): void {
    this.comandas.update((lista) => {
      const sinEsta = lista.filter((c) => c.id !== comanda.id);
      return comanda.estado === 'ENTREGADA' ? sinEsta : [...sinEsta, comanda];
    });
  }

  // Resalta la tarjeta durante 8 segundos para que se note que es nueva
  private resaltar(id: number): void {
    this.nuevas.update((s) => new Set(s).add(id));
    setTimeout(() => {
      this.nuevas.update((s) => {
        const copia = new Set(s);
        copia.delete(id);
        return copia;
      });
    }, 8_000);
  }
}
