import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { PageTitleStrategy } from './page-title.strategy';

@Component({ template: '' })
class Vazio {}

describe('PageTitleStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'historico', title: 'Histórico', component: Vazio },
          { path: 'sem-titulo', component: Vazio },
        ]),
        { provide: TitleStrategy, useExisting: PageTitleStrategy },
      ],
    });
  });

  it('expõe o título da tela e escreve a aba com a marca', async () => {
    await TestBed.inject(Router).navigateByUrl('/historico');
    expect(TestBed.inject(PageTitleStrategy).titulo()).toBe('Histórico');
    expect(TestBed.inject(Title).getTitle()).toBe('Histórico · Ludus Actius');
  });

  it('usa só a marca quando a rota não tem título', async () => {
    await TestBed.inject(Router).navigateByUrl('/sem-titulo');
    expect(TestBed.inject(PageTitleStrategy).titulo()).toBe('');
    expect(TestBed.inject(Title).getTitle()).toBe('Ludus Actius');
  });
});
