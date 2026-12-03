import { Routes } from '@angular/router';

/** Site público (sem login). Conteúdo definitivo na etapa 7. */
export const SITE_ROUTES: Routes = [
  {
    path: '',
    title: 'Consultoria online de treinamento desportivo',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'sobre',
    title: 'Conheça-nos',
    loadComponent: () =>
      import('@shared/ui/feedbacks/wip/wip.component').then((m) => m.WipComponent),
    data: { titulo: 'Conheça-nos', descricao: 'Quem somos e como trabalhamos.', etapa: 7 },
  },
  {
    path: 'contato',
    title: 'Faça parte',
    loadComponent: () =>
      import('@shared/ui/feedbacks/wip/wip.component').then((m) => m.WipComponent),
    data: { titulo: 'Faça parte do Ludus!', descricao: 'Contato para novos alunos.', etapa: 7 },
  },
];
