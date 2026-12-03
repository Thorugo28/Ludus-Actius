import { TestBed } from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BreakpointObserver } from '@angular/cdk/layout';
import { MatDialog } from '@angular/material/dialog';
import { Component } from '@angular/core';
import { ModalService } from './modal.service';

@Component({ template: '<p>conteúdo</p>' })
class Conteudo {}

describe('ModalService', () => {
  let celular = false;

  beforeEach(() => {
    celular = false;
    vi.spyOn(TestBed.inject(BreakpointObserver), 'isMatched').mockImplementation(() => celular);
  });

  afterEach(() => TestBed.inject(MatDialog).closeAll());

  it('confirmar resolve true ao confirmar', async () => {
    const promessa = TestBed.inject(ModalService).confirmar({
      titulo: 'Desativar aluno',
      pergunta: 'Ele deixa de receber semanas novas.',
      tipo: 'perigo',
      textoConfirmar: 'Desativar',
    });
    expect(await screen.findByText('Desativar aluno')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Desativar' }));
    await expect(promessa).resolves.toBe(true);
  });

  it('confirmar resolve false ao cancelar', async () => {
    const promessa = TestBed.inject(ModalService).confirmar({
      titulo: 'Sair?',
      pergunta: 'Tem certeza?',
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    await expect(promessa).resolves.toBe(false);
  });

  it('abrirErro e abrirSucesso mostram só o botão Ok', async () => {
    const erro = TestBed.inject(ModalService).abrirErro('Sem permissão');
    expect(await screen.findByText('Algo deu errado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Ok' }));
    await expect(erro).resolves.toBeUndefined();

    const sucesso = TestBed.inject(ModalService).abrirSucesso('Importado', 'Tudo certo');
    await userEvent.click(await screen.findByRole('button', { name: 'Ok' }));
    await expect(sucesso).resolves.toBeUndefined();
  });

  it('usa as larguras do design system e tela cheia no celular', () => {
    const modal = TestBed.inject(ModalService);
    const ref = modal.abrir(Conteudo, 'lg');
    expect(ref.componentInstance).toBeInstanceOf(Conteudo);
    const abrir = vi.spyOn(TestBed.inject(MatDialog), 'open');

    modal.abrir(Conteudo, 'md');
    expect(abrir.mock.calls[0][1]).toMatchObject({ width: '500px' });

    celular = true;
    modal.abrir(Conteudo, 'md');
    expect(abrir.mock.calls[1][1]).toMatchObject({ width: '100vw', height: '100dvh' });

    modal.abrir(Conteudo, 'sm');
    expect(abrir.mock.calls[2][1]).toMatchObject({ width: '320px' });
  });
});
