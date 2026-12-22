import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { authGuard, invitadoGuard, rolGuard } from './core/auth/auth.guards';

// Atajo para las secciones que todavía no armamos
const pendiente = () => import('./features/pendiente/pendiente').then((m) => m.Pendiente);

export const routes: Routes = [
  // Pantalla de login (sin menú lateral)
  {
    path: 'login',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },

  // Carta pública: la abre el cliente al escanear el QR de la mesa.
  // Sin login y sin menú. Tiene que ir ANTES del bloque de abajo, para que
  // Angular la encuentre antes de pedir sesión iniciada.
  {
    path: 'carta/:qrToken',
    loadComponent: () =>
      import('./features/carta-publica/carta-publica').then((m) => m.CartaPublica),
  },

  // Todo lo demás va dentro del "marco" con menú, y necesita sesión iniciada
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: 'salon',
        loadComponent: () => import('./features/salon/salon').then((m) => m.Salon),
        canActivate: [rolGuard('DUENO', 'ENCARGADO', 'MOZO')],
      },
      {
        path: 'reservas',
        loadComponent: () => import('./features/reservas/reservas').then((m) => m.Reservas),
        canActivate: [rolGuard('DUENO', 'ENCARGADO')],
      },
      {
        path: 'para-llevar',
        loadComponent: () => import('./features/para-llevar/para-llevar').then((m) => m.ParaLlevar),
        canActivate: [rolGuard('DUENO', 'ENCARGADO')],
      },
      {
        path: 'cocina',
        loadComponent: () => import('./features/cocina/cocina').then((m) => m.Cocina),
        canActivate: [rolGuard('DUENO', 'ENCARGADO', 'COCINA')],
      },
      {
        path: 'caja',
        loadComponent: () => import('./features/caja/caja').then((m) => m.Caja),
        canActivate: [rolGuard('DUENO', 'ENCARGADO')],
      },
      {
        path: 'carta',
        loadComponent: () => import('./features/carta/carta').then((m) => m.Carta),
        canActivate: [rolGuard('DUENO', 'ENCARGADO')],
      },
      {
        path: 'mesas',
        loadComponent: () => import('./features/mesas/mesas').then((m) => m.Mesas),
        canActivate: [rolGuard('DUENO')],
      },
      {
        path: 'usuarios',
        loadComponent: () => import('./features/usuarios/usuarios').then((m) => m.Usuarios),
        canActivate: [rolGuard('DUENO')],
      },
      {
        path: 'auditoria',
        loadComponent: () => import('./features/auditoria/auditoria').then((m) => m.Auditoria),
        canActivate: [rolGuard('DUENO')],
      },
      // Si entra a "/" a secas, lo manda a su pantalla de inicio
      { path: '', pathMatch: 'full', redirectTo: () => inject(AuthService).rutaInicial() },
    ],
  },

  // Cualquier dirección que no existe
  { path: '**', redirectTo: '' },
];
