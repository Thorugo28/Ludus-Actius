import { Routes } from '@angular/router';
import { anonGuard } from '@core/auth/auth.guards';

/** Rotas de autenticação. Cada uma é uma tela solta, sem layout de área. */
export const AUTH_ROUTES: Routes = [
  {
    path: 'entrar',
    title: 'Entrar',
    canMatch: [anonGuard],
    loadComponent: () => import('./entrar/entrar.page').then((m) => m.EntrarPage),
  },
  {
    path: 'auth/callback',
    title: 'Entrando',
    loadComponent: () =>
      import('./auth-callback/auth-callback.page').then((m) => m.AuthCallbackPage),
  },
  {
    path: 'acesso-negado',
    title: 'Acesso não liberado',
    loadComponent: () =>
      import('./acesso-negado/acesso-negado.page').then((m) => m.AcessoNegadoPage),
  },
];
