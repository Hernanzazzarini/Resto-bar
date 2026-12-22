import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { GrupoAuditoria, NOMBRE_GRUPO, RegistroAuditoria } from '../../core/models/auditoria.model';
import { AuditoriaService, LIMITE } from '../../core/services/auditoria.service';
import { hoyArgentina, sumarDias } from '../../core/utils/fechas';
import { mensajeError } from '../../core/utils/mensaje-error';
import {
  cambios,
  datosEnviados,
  describir,
  esAlerta,
  grupoDe,
  motivo,
  nombreAccion,
} from './describir';

// Normaliza para buscar sin importar tildes ni mayúsculas
const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Un registro ya "traducido" para mostrar en pantalla
interface Fila {
  registro: RegistroAuditoria;
  frase: string;
  motivo: string | null;
  alerta: boolean;
  grupo: GrupoAuditoria | null;
}

// Pantalla "Auditoría" (solo el dueño): qué se hizo en el sistema, quién y cuándo.
// Se ve un día por vez. Los filtros se aplican en el navegador (sin volver a pedir a la API).
@Component({
  selector: 'app-auditoria',
  imports: [DatePipe],
  templateUrl: './auditoria.html',
  styleUrl: './auditoria.css',
})
export class Auditoria implements OnInit {
  private readonly servicio = inject(AuditoriaService);
  protected readonly hoy = hoyArgentina();
  protected readonly limite = LIMITE;
  protected readonly nombreGrupo = NOMBRE_GRUPO;
  protected readonly grupos = Object.keys(NOMBRE_GRUPO) as GrupoAuditoria[];

  // Ayudantes que usa el HTML
  protected readonly cambios = cambios;
  protected readonly datosEnviados = datosEnviados;
  protected readonly nombreAccion = nombreAccion;

  protected readonly fecha = signal(this.hoy);
  protected readonly registros = signal<RegistroAuditoria[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  // Filtros
  protected readonly grupo = signal<GrupoAuditoria | 'todos'>('todos');
  protected readonly usuario = signal('');
  protected readonly busqueda = signal('');
  protected readonly soloAlertas = signal(false);

  // Registros abiertos (los que muestran el detalle)
  protected readonly abiertos = signal(new Set<number>());

  // Cada registro "traducido" una sola vez (no en cada redibujo)
  private readonly filas = computed<Fila[]>(() =>
    this.registros().map((r) => ({
      registro: r,
      frase: describir(r),
      motivo: motivo(r),
      alerta: esAlerta(r),
      grupo: grupoDe(r),
    })),
  );

  // Las personas que hicieron algo ese día (para el filtro "Usuario")
  protected readonly usuarios = computed(() =>
    [...new Set(this.registros().map((r) => r.usuarioNombre ?? 'Sistema'))].sort(),
  );

  protected readonly alertas = computed(() => this.filas().filter((f) => f.alerta).length);

  // Cuántos registros hay de cada grupo (para los botones de filtro)
  protected readonly porGrupo = computed(() => {
    const mapa = new Map<GrupoAuditoria, number>();
    for (const f of this.filas()) if (f.grupo) mapa.set(f.grupo, (mapa.get(f.grupo) ?? 0) + 1);
    return mapa;
  });

  // Lo que se muestra con todos los filtros aplicados
  protected readonly visibles = computed(() => {
    const texto = normalizar(this.busqueda().trim());
    return this.filas().filter(
      (f) =>
        (this.grupo() === 'todos' || f.grupo === this.grupo()) &&
        (!this.usuario() || (f.registro.usuarioNombre ?? 'Sistema') === this.usuario()) &&
        (!this.soloAlertas() || f.alerta) &&
        (!texto || normalizar(`${f.frase} ${f.motivo ?? ''}`).includes(texto)),
    );
  });

  protected readonly hayFiltros = computed(
    () => this.grupo() !== 'todos' || !!this.usuario() || !!this.busqueda() || this.soloAlertas(),
  );

  ngOnInit(): void {
    this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      this.registros.set(await this.servicio.delDia(this.fecha()));
      this.error.set(null);
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.cargando.set(false);
    }
  }

  cambiarDia(fecha: string): void {
    if (!fecha) return;
    this.fecha.set(fecha);
    this.abiertos.set(new Set());
    this.cargar();
  }

  moverDia(dias: number): void {
    this.cambiarDia(sumarDias(this.fecha(), dias));
  }

  limpiarFiltros(): void {
    this.grupo.set('todos');
    this.usuario.set('');
    this.busqueda.set('');
    this.soloAlertas.set(false);
  }

  // Abre o cierra el detalle de un registro
  alternar(id: number): void {
    this.abiertos.update((s) => {
      const nuevo = new Set(s);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  // El JSON completo, prolijo, para el que quiera ver todo
  protected json(valor: unknown): string {
    return JSON.stringify(valor, null, 2);
  }
}
