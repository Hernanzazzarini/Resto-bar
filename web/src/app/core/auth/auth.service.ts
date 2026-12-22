import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LoginRespuesta, Rol, Usuario } from '../models/usuario.model';

const CLAVE_TOKEN = 'rb_token';
const CLAVE_USUARIO = 'rb_usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  // Signals: valores "vivos". Cuando cambian, la pantalla se actualiza sola.
  private readonly _token = signal<string | null>(null);
  private readonly _usuario = signal<Usuario | null>(null);

  // Solo lectura para el resto de la app
  readonly token = this._token.asReadonly();
  readonly usuario = this._usuario.asReadonly();
  readonly logueado = computed(() => this._usuario() !== null);

  constructor() {
    this.restaurarSesion();
  }

  // POST /api/auth/login -> guarda el token y el usuario
  async login(email: string, password: string): Promise<Usuario> {
    const respuesta = await firstValueFrom(
      this.http.post<LoginRespuesta>('/api/auth/login', { email, password }),
    );
    localStorage.setItem(CLAVE_TOKEN, respuesta.accessToken);
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(respuesta.usuario));
    this._token.set(respuesta.accessToken);
    this._usuario.set(respuesta.usuario);
    return respuesta.usuario;
  }

  logout(): void {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
    this._token.set(null);
    this._usuario.set(null);
    this.router.navigateByUrl('/login');
  }

  // Cualquier usuario cambia su propia contraseña (PATCH /api/auth/mi-password)
  async cambiarMiPassword(actual: string, nueva: string): Promise<void> {
    await firstValueFrom(this.http.patch<void>('/api/auth/mi-password', { actual, nueva }));
  }

  // Trae de la API los datos actuales del usuario (GET /api/auth/me).
  // Sirve si el dueño le cambió el nombre o el rol mientras tenía la sesión abierta:
  // el menú se actualiza al recargar la página.
  async refrescarPerfil(): Promise<void> {
    try {
      const yo = await firstValueFrom(this.http.get<Usuario>('/api/auth/me'));
      const usuario: Usuario = { id: yo.id, nombre: yo.nombre, email: yo.email, rol: yo.rol };
      localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
      this._usuario.set(usuario);
    } catch {
      // Si falla (sin conexión), se sigue con los datos guardados.
      // Si el usuario fue desactivado, el interceptor ya cerró la sesión (401).
    }
  }

  tieneRol(...roles: Rol[]): boolean {
    const usuario = this._usuario();
    return usuario !== null && roles.includes(usuario.rol);
  }

  // Pantalla de inicio según el rol: la cocina va directo a sus comandas
  rutaInicial(): string {
    return this._usuario()?.rol === 'COCINA' ? '/cocina' : '/salon';
  }

  // Al recargar la página (F5), recupera la sesión si el token sigue vigente
  private restaurarSesion(): void {
    const token = localStorage.getItem(CLAVE_TOKEN);
    const usuario = localStorage.getItem(CLAVE_USUARIO);
    if (!token || !usuario || this.tokenVencido(token)) {
      localStorage.removeItem(CLAVE_TOKEN);
      localStorage.removeItem(CLAVE_USUARIO);
      return;
    }
    this._token.set(token);
    this._usuario.set(JSON.parse(usuario));
    // setTimeout: espera a que la app termine de arrancar antes de llamar a la API
    setTimeout(() => this.refrescarPerfil());
  }

  // El token JWT tiene 3 partes separadas por puntos; la del medio guarda "exp"
  // (la fecha de vencimiento, en segundos)
  private tokenVencido(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }
}
