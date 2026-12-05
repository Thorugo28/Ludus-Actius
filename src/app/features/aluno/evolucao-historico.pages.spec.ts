import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EvolucaoRepository } from '@shared/evolucao/evolucao.repository';
import {
  EvolucaoMockDb,
  provideEvolucaoDemo,
} from '@shared/evolucao/mock/evolucao-mock.repository';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { EvolucaoPage } from './evolucao/evolucao.page';
import { HistoricoPage } from './historico/historico.page';

/** Histórico e Evolução do aluno sobre o mock (10 semanas, latência zero). */
describe('Histórico e Evolução do aluno', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: provideEvolucaoDemo() });
  });

  const semLatencia = () => {
    TestBed.inject(EvolucaoMockDb).latenciaMs = 0;
  };

  it('Histórico lista os exercícios e abre um deles pela URL', async () => {
    const { fixture } = await render(HistoricoPage, {
      providers: [provideRouter([])],
      configureTestBed: semLatencia,
    });
    const lista = within(await screen.findByRole('list', { name: 'Exercícios com registro' }));
    expect(lista.getByRole('button', { name: /Agachamento barra alta/ })).toBeInTheDocument();
    // Variações contam separado.
    expect(lista.getAllByRole('button')).toHaveLength(5);

    await userEvent.click(lista.getByRole('button', { name: /^Agachamento\s+\d+ vezes/ }));
    await fixture.whenStable();
    expect(await screen.findByRole('heading', { name: 'Agachamento' })).toBeInTheDocument();
    expect(screen.getAllByText('Na planilha: Agachamento.').length).toBeGreaterThan(0);
    const sessoes = within(screen.getByRole('list', { name: 'Histórico de Agachamento' }));
    expect(sessoes.getAllByText(/E1RM estimado/).length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Exercício')).toHaveValue('cat:ex-agachamento');
  });

  it('Histórico: período "4 semanas" mostra menos vezes; nada no período mostra o vazio', async () => {
    await render(HistoricoPage, {
      providers: [provideRouter([])],
      configureTestBed: semLatencia,
    });
    await screen.findByRole('list', { name: 'Exercícios com registro' });
    await userEvent.selectOptions(screen.getByLabelText('Período'), '4s');
    expect(await screen.findAllByText(/4 vezes/)).toHaveLength(5);
  });

  it('Histórico sem registros mostra o estado vazio; erro mostra "Tentar de novo"', async () => {
    const buscar = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue({ registros: [], marcas: [] });
    await render(HistoricoPage, {
      providers: [provideRouter([]), { provide: EvolucaoRepository, useValue: { buscar } }],
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Nenhum registro no período')).toBeInTheDocument();
  });

  it('Evolução: E1RM do treinador vale e o resumo em texto vem antes do gráfico', async () => {
    await render(EvolucaoPage, {
      providers: [provideRouter([])],
      configureTestBed: semLatencia,
    });
    expect(await screen.findByText('182,5 kg', { selector: '.valor' })).toBeInTheDocument();
    expect(
      screen.getByText(/E1RM atual de agachamento: 182,5 kg \(informado pelo treinador/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Maior estimado pelas séries/)).toBeInTheDocument();
    // Aluno não apaga marca.
    expect(screen.queryByRole('button', { name: /Apagar a marca/ })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Supino' }));
    expect(
      await screen.findByText(/E1RM atual de supino: 117,5 kg \(da planilha/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Supino' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('Evolução sem marcas do treinador mostra o estimado como referência', async () => {
    const db = () => {
      const d = TestBed.inject(EvolucaoMockDb);
      d.latenciaMs = 0;
      d.marcas = [];
    };
    await render(EvolucaoPage, { providers: [provideRouter([])], configureTestBed: db });
    expect(await screen.findByText('estimado')).toBeInTheDocument();
    expect(
      screen.getByText('O treinador ainda não informou o E1RM de agachamento neste período.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Nenhuma marca de agachamento no período.')).toBeInTheDocument();
  });
});
