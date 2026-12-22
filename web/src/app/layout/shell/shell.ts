import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { NOMBRE_ROL } from '../../core/models/usuario.model';
import { EVENTOS, TiempoRealService } from '../../core/tiempo-real/tiempo-real.service';
import { sonar } from '../../core/utils/sonido';
import { MENU } from './menu';
import { MiPassword } from './mi-password/mi-password';

// Aviso flotante (abajo a la derecha)
interface Aviso {
  id: number;
  texto: string;
}

// El "marco" de la app: menú lateral + contenido de la sección elegida
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MiPassword],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly tiempoReal = inject(TiempoRealService);

  protected readonly avisos = signal<Aviso[]>([]);
  protected readonly miPassword = signal(false); // ventana "Cambiar contraseña" abierta
  private proximoId = 1;

  // Solo los botones que corresponden al rol del usuario logueado
  protected readonly menu = computed(() => {
    const usuario = this.auth.usuario();
    return usuario ? MENU.filter((item) => item.roles.includes(usuario.rol)) : [];
  });

  protected readonly nombreRol = computed(() => {
    const usuario = this.auth.usuario();
    return usuario ? NOMBRE_ROL[usuario.rol] : '';
  });

  // Iniciales para el circulito del usuario: "Martín Gómez" -> "MG"
  protected readonly iniciales = computed(() =>
    (this.auth.usuario()?.nombre ?? '')
      .split(' ')
      .map((parte) => parte[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
  );

  constructor() {
    // La cocina marcó un pedido como listo: aviso a los mozos en cualquier pantalla
    this.tiempoReal
      .escuchar<{ titulo: string }>(EVENTOS.COMANDA_LISTA)
      .pipe(takeUntilDestroyed())
      .subscribe(({ titulo }) => this.mostrarAviso(`${titulo}: pedido listo para llevar`));
  }

  cerrarAviso(id: number): void {
    this.avisos.update((lista) => lista.filter((a) => a.id !== id));
  }

  private mostrarAviso(texto: string): void {
    const id = this.proximoId++;
    this.avisos.update((lista) => [...lista, { id, texto }]);
    sonar('aviso');
    setTimeout(() => this.cerrarAviso(id), 10_000); // se va solo a los 10 segundos
  }
}
