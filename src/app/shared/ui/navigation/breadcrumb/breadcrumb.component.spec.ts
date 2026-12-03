import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import { BreadcrumbComponent, montarMigalhas } from './breadcrumb.component';

@Component({ template: '' })
class Vazio {}

@Component({
  imports: [BreadcrumbComponent, RouterOutlet],
  template: '<la-breadcrumb /><router-outlet />',
})
class Host {}

const rotas = [
  {
    path: 'alunos',
    data: { breadcrumb: 'Alunos' },
    children: [
      { path: '', component: Vazio },
      {
        path: ':alunoId',
        data: { breadcrumb: 'Aluno' },
        children: [
          { path: '', component: Vazio },
          { path: 'importar', component: Vazio, data: { breadcrumb: 'Importar' } },
        ],
      },
    ],
  },
];

describe('montarMigalhas', () => {
  it('junta os rótulos das rotas ativas sem repetir a mesma URL', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(rotas)] });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/alunos/a1/importar');
    expect(montarMigalhas(router.routerState.snapshot.root)).toEqual([
      { rotulo: 'Alunos', url: '/alunos' },
      { rotulo: 'Aluno', url: '/alunos/a1' },
      { rotulo: 'Importar', url: '/alunos/a1/importar' },
    ]);
  });
});

describe('BreadcrumbComponent', () => {
  it('mostra links e marca a página atual', async () => {
    const { navigate } = await render(Host, { providers: [provideRouter(rotas)] });
    await navigate('/alunos/a1/importar');
    expect(screen.getByRole('link', { name: 'Alunos' })).toHaveAttribute('href', '/alunos');
    expect(screen.getByText('Importar')).toHaveAttribute('aria-current', 'page');
  });

  it('não aparece no primeiro nível', async () => {
    const { navigate } = await render(Host, { providers: [provideRouter(rotas)] });
    await navigate('/alunos');
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
