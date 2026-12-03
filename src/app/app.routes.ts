import { Routes } from '@angular/router';
import { authGuard, papelGuard } from '@core/auth/auth.guards';

/** Rotas de topo (01-arquitetura §6). Tudo lazy. */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('@shared/ui/layouts/site-layout/site-layout.component').then(
        (m) => m.SiteLayoutComponent,
      ),
    loadChildren: () => import('@features/site/site.routes').then((m) => m.SITE_ROUTES),
  },
  {
    path: '',
    loadChildren: () => import('@features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'app',
    canActivate: [authGuard, papelGuard('aluno')],
    loadComponent: () =>
      import('@shared/ui/layouts/app-layout/app-layout.component').then(
        (m) => m.AppLayoutComponent,
      ),
    loadChildren: () => import('@features/aluno/aluno.routes').then((m) => m.ALUNO_ROUTES),
  },
  {
    path: 'painel',
    canActivate: [authGuard, papelGuard('treinador')],
    loadComponent: () =>
      import('@shared/ui/layouts/painel-layout/painel-layout.component').then(
        (m) => m.PainelLayoutComponent,
      ),
    loadChildren: () =>
      import('@features/treinador/treinador.routes').then((m) => m.TREINADOR_ROUTES),
  },
  {
    path: '**',
    title: 'Página não encontrada',
    loadComponent: () =>
      import('@shared/ui/feedbacks/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
