import { effect, inject, Injectable, signal } from '@angular/core';
import { filter, map, Observable, Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { AuthService } from '../auth/auth.service';

// Los mismos nombres de eventos que usa la API (tiempo-real/eventos.ts)
export const EVENTOS = {
  MESA_ESTADO: 'mesa:estado',
  ORDEN_ACTUALIZADA: 'orden:actualizada',
  TURNO_CAMBIO: 'turno:cambio',
  COMANDA_NUEVA: 'cocina:comanda-nueva',
  COMANDA_ESTADO: 'cocina:comanda-estado',
  COMANDA_LISTA: 'cocina:comanda-lista',
} as const;

// Mantiene UNA conexión con la API (Socket.IO) mientras haya sesión iniciada.
// Todo lo que llega pasa por "eventos$" y cada pantalla toma solo lo que le interesa.
@Injectable({ providedIn: 'root' })
export class TiempoRealService {
  private readonly auth = inject(AuthService);
  private socket: Socket | null = null;

  private readonly eventos$ = new Subject<{ evento: string; datos: unknown }>();
  private readonly conexiones$ = new Subject<void>();

  // true = conectado: se muestra el puntito verde "En vivo"
  readonly conectado = signal(false);

  constructor() {
    // Cada vez que cambia el token (login / logout), conecta o desconecta
    effect(() => {
      const token = this.auth.token();
      this.socket?.disconnect();
      this.socket = null;
      this.conectado.set(false);
      if (token) this.conectar(token);
    });
  }

  // Devuelve un Observable con cada aviso de ese evento.
  // Funciona aunque la conexión todavía no exista o se reconecte.
  escuchar<T>(evento: string): Observable<T> {
    return this.eventos$.pipe(
      filter((e) => e.evento === evento),
      map((e) => e.datos as T),
    );
  }

  // Avisa cada vez que se (re)conecta: sirve para recargar los datos
  // por si se perdió algún evento mientras no había conexión
  alConectar(): Observable<void> {
    return this.conexiones$.asObservable();
  }

  private conectar(token: string): void {
    // "/tiempo-real" es el namespace del gateway de NestJS.
    // Pasa por el proxy de Angular igual que /api (ver proxy.conf.json).
    const socket = io('/tiempo-real', { auth: { token }, transports: ['websocket'] });

    socket.on('connect', () => {
      this.conectado.set(true);
      this.conexiones$.next();
    });
    socket.on('disconnect', () => this.conectado.set(false));
    // onAny recibe TODOS los eventos que manda la API
    socket.onAny((evento: string, datos: unknown) => this.eventos$.next({ evento, datos }));

    this.socket = socket;
  }
}
