import { Routes } from '@angular/router';

const wip = () => import('@shared/ui/feedbacks/wip/wip.component').then((m) => m.WipComponent);

/** Painel do treinador. Telas placeholder (la-wip) até as etapas 3 a 5. */
export const TREINADOR_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'alunos' },
  {
    path: 'alunos',
    data: { breadcrumb: 'Alunos' },
    children: [
      {
        path: '',
        title: 'Alunos',
        loadComponent: wip,
        data: { titulo: 'Alunos', descricao: 'Lista de alunos com busca e status.', etapa: 5 },
      },
      {
        path: ':alunoId',
        data: { breadcrumb: 'Aluno' },
        children: [
          {
            path: '',
            title: 'Aluno',
            loadComponent: wip,
            data: { titulo: 'Aluno', descricao: 'Dados, semanas, feedbacks e séries.', etapa: 5 },
          },
          {
            path: 'semanas/:semanaId',
            title: 'Semana do aluno',
            loadComponent: wip,
            data: {
              breadcrumb: 'Semana',
              titulo: 'Semana do aluno',
              descricao: 'Prescrição e registro lado a lado.',
              etapa: 5,
            },
          },
          {
            path: 'importar',
            title: 'Importar planilha',
            loadComponent: wip,
            data: {
              breadcrumb: 'Importar planilha',
              titulo: 'Importar planilha',
              descricao: 'Upload do .xlsx v2, prévia e confirmação.',
              etapa: 4,
            },
          },
        ],
      },
    ],
  },
  {
    path: 'exportar',
    title: 'Exportar',
    loadComponent: wip,
    data: {
      breadcrumb: 'Exportar',
      titulo: 'Exportar planilha',
      descricao: 'Gera o .xlsx no layout v2.',
      etapa: 5,
    },
  },
];
