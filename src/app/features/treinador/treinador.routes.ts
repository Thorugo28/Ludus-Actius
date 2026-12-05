import { Routes } from '@angular/router';
import { adminGuard } from '@core/auth/auth.guards';

/**
 * Painel do treinador: alunos, aluno, semana do aluno, importar e exportar (etapa 5);
 * evolução/histórico do aluno e catálogo de exercícios (etapa 6); treinadores (só o mestre).
 */
export const TREINADOR_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'alunos' },
  {
    path: 'alunos',
    data: { breadcrumb: 'Alunos' },
    children: [
      {
        path: '',
        title: 'Alunos',
        loadComponent: () => import('./alunos/alunos.page').then((m) => m.AlunosPage),
      },
      {
        path: ':alunoId',
        data: { breadcrumb: 'Aluno' },
        children: [
          {
            path: '',
            title: 'Aluno',
            loadComponent: () =>
              import('./aluno-detalhe/aluno-detalhe.page').then((m) => m.AlunoDetalhePage),
          },
          {
            path: 'semanas/:semanaId',
            title: 'Semana do aluno',
            loadComponent: () => import('./semana/semana.page').then((m) => m.SemanaPage),
            data: { breadcrumb: 'Semana' },
          },
          {
            path: 'evolucao',
            title: 'Evolução do aluno',
            loadComponent: () =>
              import('./aluno-evolucao/aluno-evolucao.page').then((m) => m.AlunoEvolucaoPage),
            data: { breadcrumb: 'Evolução' },
          },
          {
            path: 'importar',
            title: 'Importar planilha',
            loadComponent: () => import('./importar/importar.page').then((m) => m.ImportarPage),
            data: { breadcrumb: 'Importar planilha' },
          },
        ],
      },
    ],
  },
  {
    path: 'exercicios',
    title: 'Exercícios',
    loadComponent: () => import('./exercicios/exercicios.page').then((m) => m.ExerciciosPage),
    data: { breadcrumb: 'Exercícios' },
  },
  {
    path: 'treinadores',
    title: 'Treinadores',
    canActivate: [adminGuard],
    loadComponent: () => import('./treinadores/treinadores.page').then((m) => m.TreinadoresPage),
    data: { breadcrumb: 'Treinadores' },
  },
  {
    path: 'exportar',
    title: 'Exportar',
    loadComponent: () => import('./exportar/exportar.page').then((m) => m.ExportarPage),
    data: { breadcrumb: 'Exportar' },
  },
];
