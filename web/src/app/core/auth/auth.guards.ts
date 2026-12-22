import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Rol } from '../models/usuario.model';

// Solo deja pasar si hay sesión iniciada; si no, manda al login
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logueado() ? true : inject(Router).parseUrl('/login');
};

// Para la pantalla de login: si ya hay sesión, no tiene sentido mostrarla
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logueado() ? inject(Router).parseUrl(auth.rutaInicial()) : true;
};

// Solo deja pasar a los roles indicados. Uso: canActivate: [rolGuard('DUENO')]
export function rolGuard(...roles: Rol[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    return auth.tieneRol(...roles) ? true : inject(Router).parseUrl(auth.rutaInicial());
  };
}
