import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DEFAULT_OPTIONS } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import {
  EvolucaoMockDb,
  provideEvolucaoDemo,
} from '@shared/evolucao/mock/evolucao-mock.repository';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { AlunoEvolucaoPage } from './aluno-evolucao/aluno-evolucao.page';
import { CatalogoMockDb } from './data/mock/catalogo-mock';
import {
  TreinadorMockDb,
  provideDadosTreinadorDemo,
} from './data/mock/repositorios-treinador-mock';
import { ExerciciosPage } from './exercicios/exercicios.page';

/** Etapa 6 no painel: evolução do aluno (E1RM de cabeça) e catálogo de exercícios. */
describe('painel: evolução e exercícios', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ...provideDadosTreinadorDemo(),
        ...provideEvolucaoDemo(),
        {
          provide: MAT_DIALOG_DEFAULT_OPTIONS,
          useValue: { autoFocus: false, restoreFocus: false },
        },
      ],
    });
  });

  const semLatencia = () => {
    TestBed.inject(TreinadorMockDb).latenciaMs = 0;
    TestBed.inject(EvolucaoMockDb).latenciaMs = 0;
    TestBed.inject(CatalogoMockDb).latenciaMs = 0;
  };

  async function abrirEvolucao() {
    const r = await render(AlunoEvolucaoPage, {
      providers: [provideRouter([])],
      inputs: { alunoId: 'aluno-demo' },
      configureTestBed: semLatencia,
    });
    await screen.findByText(/E1RM atual de agachamento/);
    return r;
  }

  it('treinador informa o E1RM de cabeça e ele passa a valer', async () => {
    await abrirEvolucao();
    expect(await screen.findByText('Aluno Demo')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Terra' }));
    await screen.findByText(/E1RM atual de terra: 212,5 kg/);

    await userEvent.click(screen.getByRole('button', { name: 'Salvar E1RM' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Informe o E1RM em kg');

    await userEvent.type(screen.getByLabelText('E1RM (kg)'), '230');
    await userEvent.type(screen.getByLabelText('Observação (opcional)'), 'Puxou fácil');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar E1RM' }));
    expect(
      await screen.findByText(/E1RM atual de terra: 230 kg \(informado pelo treinador/),
    ).toBeInTheDocument();
    expect(screen.getByText('“Puxou fácil”')).toBeInTheDocument();
    expect(screen.getByLabelText('E1RM (kg)')).toHaveValue('');
  });

  it('data no futuro é recusada', async () => {
    await abrirEvolucao();
    await userEvent.type(screen.getByLabelText('E1RM (kg)'), '200');
    const data = screen.getByLabelText('Data');
    await userEvent.clear(data);
    await userEvent.type(data, '2999-01-01');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar E1RM' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Informe uma data até hoje.');
  });

  it('apaga a marca informada (com confirmação)', async () => {
    await abrirEvolucao();
    await userEvent.click(screen.getByRole('button', { name: /Apagar a marca de 182,5 kg/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Apagar' }));
    expect(
      await screen.findByText(/E1RM atual de agachamento: 177,5 kg \(da planilha/),
    ).toBeInTheDocument();
    expect(await screen.findByText('Marca apagada.')).toBeInTheDocument();
  });

  it('aba Histórico mostra a mesma visão do aluno', async () => {
    await abrirEvolucao();
    await userEvent.click(screen.getByRole('tab', { name: /Histórico/ }));
    expect(
      await screen.findByRole('list', { name: 'Exercícios com registro' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Exercícios' })).toHaveAttribute(
      'href',
      '/painel/exercicios',
    );
  });

  it('catálogo: "Agachamento." já conta junto; junta duas grafias e separa de novo', async () => {
    await render(ExerciciosPage, { providers: [provideRouter([])], configureTestBed: semLatencia });
    const lista = within(await screen.findByRole('list', { name: 'Exercícios' }));
    expect(lista.getByRole('heading', { name: 'Agachamento' })).toBeInTheDocument();
    expect(lista.queryByRole('heading', { name: 'Agachamento.' })).toBeNull();

    const pausa = lista.getByRole('heading', { name: 'Supino Comp com Pausa' }).closest('li')!;
    await userEvent.click(within(pausa as HTMLElement).getByRole('button', { name: /Juntar com/ }));
    await userEvent.selectOptions(
      await screen.findByLabelText('Juntar com'),
      'supino comp pausado',
    );
    await userEvent.click(screen.getByRole('radio', { name: 'Supino Comp Pausado' }));
    await userEvent.click(screen.getByRole('button', { name: 'Juntar' }));
    await screen.findByText(/Exercícios juntados/);

    const junto = await screen.findByRole('list', { name: 'Nomes que contam como este exercício' });
    expect(within(junto).getByText('Supino Comp com Pausa')).toBeInTheDocument();

    await userEvent.click(
      within(junto).getByRole('button', { name: 'Separar Supino Comp com Pausa' }),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Separar' }));
    await screen.findByText('Nome separado.');
    expect(
      await screen.findByRole('heading', { name: 'Supino Comp com Pausa' }),
    ).toBeInTheDocument();
  });

  it('catálogo: escolhe o exercício que representa o supino e busca pela URL', async () => {
    await render(ExerciciosPage, { providers: [provideRouter([])], configureTestBed: semLatencia });
    await screen.findByRole('list', { name: 'Exercícios' });
    await userEvent.selectOptions(
      screen.getByLabelText('Representa na Evolução', { selector: '#base-supino\\ comp\\ tng' }),
      'supino',
    );
    await screen.findByText(/“Supino Comp TNG” agora representa o supino/);
    expect(
      screen.getByLabelText('Representa na Evolução', { selector: '#base-supino' }),
    ).toHaveValue('');

    await userEvent.type(screen.getByLabelText('Buscar'), 'nordica');
    expect(await screen.findAllByRole('heading', { level: 2 })).toHaveLength(1);
  });
});
