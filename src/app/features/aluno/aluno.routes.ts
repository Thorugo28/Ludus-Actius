import { Routes } from '@angular/router';

/**
 * Área do aluno: Início, Treino do dia, Informações (etapa 2) e Histórico e
 * Evolução (etapa 6, telas em `@shared/evolucao`, que o painel também usa).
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
    loadComponent: () => import('./historico/historico.page').then((m) => m.HistoricoPage),
  },
  {
    path: 'evolucao',
    title: 'Evolução',
    loadComponent: () => import('./evolucao/evolucao.page').then((m) => m.EvolucaoPage),
  },
  {
    path: 'informacoes',
    title: 'Informações',
    loadComponent: () => import('./informacoes/informacoes.page').then((m) => m.InformacoesPage),
  },
];
