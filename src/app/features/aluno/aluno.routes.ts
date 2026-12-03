import { Routes } from '@angular/router';

const wip = () => import('@shared/ui/feedbacks/wip/wip.component').then((m) => m.WipComponent);

/**
 * Área do aluno. Etapa 2: Início, Treino do dia e Informações com dados de mock
 * (repositórios em `data/`). Histórico e Evolução ficam para a etapa 6.
 */
export const ALUNO_ROUTES: Routes = [
  {
    path: '',
    title: 'Início',
    loadComponent: () => import('./inicio/inicio.page').then((m) => m.InicioPage),
  },
  {
    path: 'treino/:diaId',
    title: 'Treino do dia',
    loadComponent: () =>
      import('./treino-do-dia/treino-do-dia.page').then((m) => m.TreinoDoDiaPage),
  },
  {
    path: 'historico',
    title: 'Histórico',
    loadComponent: wip,
    data: {
      titulo: 'Histórico',
      descricao: 'Séries registradas por exercício e período.',
      etapa: 6,
    },
  },
  {
    path: 'evolucao',
    title: 'Evolução',
    loadComponent: wip,
    data: {
      titulo: 'Evolução',
      descricao: 'Evolução do E1RM em agachamento, supino e terra.',
      etapa: 6,
    },
  },
  {
    path: 'informacoes',
    title: 'Informações',
    loadComponent: () => import('./informacoes/informacoes.page').then((m) => m.InformacoesPage),
  },
];
