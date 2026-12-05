import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { SECOES_SITE } from '@core/routing/route-paths';

/**
 * Site público (sem login). Página única, como a POC aprovada pelo Miguel: /sobre e /contato
 * continuam valendo e levam à seção da home (#sobre, #contato).
 */
export const SITE_ROUTES: Routes = [
  {
    path: '',
    title: 'Consultoria online de treinamento desportivo',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'sobre',
    redirectTo: () => inject(Router).createUrlTree(['/'], { fragment: SECOES_SITE.sobre }),
  },
  {
    path: 'contato',
    redirectTo: () => inject(Router).createUrlTree(['/'], { fragment: SECOES_SITE.contato }),
  },
];
