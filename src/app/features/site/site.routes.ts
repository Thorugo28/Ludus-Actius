import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { SECOES_SITE } from '@core/routing/route-paths';

/**
 * Site público (sem login). Página única, como a POC aprovada pelo Miguel. Endereços antigos:
 * /contato leva à seção Faça parte (#contato); /sobre (o Conheça-nos saiu) leva à home.
 */
export const SITE_ROUTES: Routes = [
  {
    path: '',
    title: 'Consultoria online de treinamento desportivo',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'privacidade',
    title: 'Política de privacidade',
    loadComponent: () => import('./legal/privacidade.page').then((m) => m.PrivacidadePage),
  },
  {
    path: 'termos',
    title: 'Termos de uso',
    loadComponent: () => import('./legal/termos.page').then((m) => m.TermosPage),
  },
  {
    path: 'sobre',
    redirectTo: '/',
    pathMatch: 'full',
  },
  {
    path: 'contato',
    redirectTo: () => inject(Router).createUrlTree(['/'], { fragment: SECOES_SITE.contato }),
  },
];
