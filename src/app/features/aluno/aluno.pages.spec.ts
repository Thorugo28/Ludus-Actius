import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { InformacoesState } from './data/informacoes.state';
import { AlunoMockDb } from './data/mock/aluno-mock.db';
import { provideDadosDemo, TreinoMockRepository } from './data/mock/repositorios-mock';
import { SemanaState } from './data/semana.state';
import { TreinoDoDiaState } from './data/treino-do-dia.state';
import { TreinoRepository } from './data/treino.repository';
import { InformacoesPage } from './informacoes/informacoes.page';
import { InicioPage } from './inicio/inicio.page';
import { TreinoDoDiaPage } from './treino-do-dia/treino-do-dia.page';

/** Páginas com os estados reais sobre os repositórios do modo demonstração (latência zero). */
describe('páginas do aluno', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: provideDadosDemo() });
  });

  afterEach(() => vi.restoreAllMocks());

  function semLatencia(): void {
    TestBed.inject(AlunoMockDb).latenciaMs = 0;
  }

  describe('InicioPage', () => {
    it('mostra a semana, o objetivo e os dias com link', async () => {
      await render(InicioPage, { providers: [provideRouter([])], configureTestBed: semLatencia });
      expect(await screen.findByRole('heading', { name: 'Semana 3 de 5' })).toBeInTheDocument();
      expect(screen.getByLabelText('Objetivo do ciclo')).toHaveTextContent('Subir o E1RM');
      const dias = within(screen.getByRole('list', { name: 'Dias de treino da semana' }));
      expect(dias.getByRole('link', { name: /Dia 2/ })).toHaveAttribute(
        'href',
        '/app/treino/dia-2',
      );
      expect(dias.getByRole('link', { name: /Dia 1/ })).toHaveTextContent('Feedback enviado');
      expect(dias.queryByRole('link', { name: /Dia 5/ })).toBeNull();
      expect(dias.getByText('Descanso')).toBeInTheDocument();
    });

    it('sem semana publicada mostra o estado vazio', async () => {
      await render(InicioPage, {
        providers: [
          provideRouter([]),
          { provide: TreinoRepository, useValue: { buscarSemanaAtual: async () => null } },
        ],
      });
      expect(await screen.findByText('Nenhuma semana publicada ainda')).toBeInTheDocument();
    });

    it('erro de carregamento mostra "Tentar de novo"', async () => {
      const buscarSemanaAtual = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
      await render(InicioPage, {
        providers: [
          provideRouter([]),
          { provide: TreinoRepository, useValue: { buscarSemanaAtual } },
        ],
      });
      expect(await screen.findByText('Sem conexão')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
      expect(buscarSemanaAtual).toHaveBeenCalledTimes(2);
    });
  });

  describe('TreinoDoDiaPage', () => {
    async function abrir(diaId: string) {
      const r = await render(TreinoDoDiaPage, {
        inputs: { diaId },
        providers: [provideRouter([])],
        configureTestBed: semLatencia,
      });
      return r;
    }

    it('mostra o comentário do treinador, os exercícios e o feedback', async () => {
      await abrir('dia-2');
      expect(await screen.findByRole('heading', { name: 'Dia 2' })).toBeInTheDocument();
      expect(screen.getByLabelText('Comentário do treinador')).toHaveTextContent('empurrar o chão');
      const exercicios = within(screen.getByRole('list', { name: 'Exercícios do dia' }));
      expect(exercicios.getAllByRole('listitem')).toHaveLength(4);
      expect(screen.getByRole('heading', { name: 'Feedback do Dia 2' })).toBeInTheDocument();
      const nav = await screen.findByRole('navigation', { name: 'Dias da semana' });
      expect(within(nav).getByRole('link', { name: /Dia 2/ })).toHaveAttribute(
        'aria-current',
        'page',
      );
    });

    it('registra uma série e mostra "Salvando…"', async () => {
      await abrir('dia-3');
      await screen.findByRole('heading', { name: 'Dia 3' });
      await userEvent.click(screen.getByRole('button', { name: 'Série 1 de Supino reto feita' }));
      expect(screen.getByRole('button', { name: 'Série 1 de Supino reto feita' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(screen.getByRole('textbox', { name: 'Peso da série 1 de Supino reto' })).toHaveValue(
        '105',
      );
      expect(screen.getAllByText(/Salvando/).length).toBeGreaterThan(0);
      expect(TestBed.inject(TreinoDoDiaState).sync()['serie:dia-3-ex-2:1']).toBe('salvando');
    });

    it('dia de descanso não tem registro', async () => {
      await abrir('dia-5');
      expect(await screen.findByText('Dia de descanso')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Feedback do dia/ })).toBeNull();
    });

    it('dia inexistente mostra "Dia não encontrado" com link para a semana', async () => {
      await abrir('nao-existe');
      expect(await screen.findByText('Dia não encontrado')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Ver a semana' })).toHaveAttribute('href', '/app');
    });

    it('outro erro mostra "Tentar de novo"', async () => {
      vi.spyOn(TreinoMockRepository.prototype, 'buscarDia').mockRejectedValue({ status: 500 });
      await abrir('dia-1');
      expect(await screen.findByText('Erro no servidor')).toBeInTheDocument();
      vi.mocked(TreinoMockRepository.prototype.buscarDia).mockRestore();
      await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
      expect(await screen.findByRole('heading', { name: 'Dia 1' })).toBeInTheDocument();
    });

    it('"Feedback do dia" leva ao formulário; sem conexão oferece reenviar', async () => {
      await abrir('dia-4');
      await screen.findByRole('heading', { name: 'Dia 4' });
      Element.prototype.scrollIntoView = vi.fn();
      await userEvent.click(screen.getByRole('button', { name: 'Feedback do dia' }));
      expect(Element.prototype.scrollIntoView).toHaveBeenCalled();

      const state = TestBed.inject(TreinoDoDiaState);
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      state.alterarSerie('dia-4-ex-1', 1, { reps: 8 });
      await state.reenviar();
      expect(await screen.findByText('1 alteração não enviada')).toBeInTheDocument();
      vi.restoreAllMocks();
      await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
      expect(await screen.findByText(/Tudo salvo/)).toBeInTheDocument();
    });

    it('envia o feedback e mostra quando foi enviado', async () => {
      await abrir('dia-4');
      await screen.findByRole('heading', { name: 'Dia 4' });
      const satisfacao = screen.getByRole('group', { name: 'Satisfação geral com o treino' });
      await userEvent.click(within(satisfacao).getByRole('radio', { name: '3' }));
      await userEvent.click(screen.getByRole('button', { name: 'Enviar feedback' }));
      expect(await screen.findByText(/Enviado em/)).toBeInTheDocument();
      expect(TestBed.inject(SemanaState).dias().length).toBeGreaterThan(0);
    });
  });

  describe('InformacoesPage', () => {
    it('mostra recomendações, escala de RPE e a tabela com kg pelo E1RM', async () => {
      await render(InformacoesPage, { configureTestBed: semLatencia });
      expect(await screen.findByRole('heading', { name: 'Recomendações' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Escala de RPE' })).toBeInTheDocument();
      const tabela = screen.getByRole('table', { name: 'Carga em kg por percentual do E1RM' });
      const linha90 = within(tabela).getByRole('row', { name: /^90%/ });
      // 90% de 190 = 171 → 170; de 125 = 112,5; de 220 = 198 → 197,5
      expect(
        within(linha90)
          .getAllByRole('cell')
          .map((c) => c.textContent?.trim()),
      ).toEqual(['170', '112,5', '197,5']);
    });

    it('sem E1RM avisa e erro oferece tentar de novo', async () => {
      const buscar = vi
        .fn()
        .mockRejectedValueOnce({ status: 500 })
        .mockResolvedValue({ recomendacoes: [], marcas: [] });
      const { InformacoesRepository } = await import('./data/informacoes.repository');
      await render(InformacoesPage, {
        providers: [{ provide: InformacoesRepository, useValue: { buscar } }],
      });
      await userEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));
      expect(await screen.findByText(/E1RM ainda não foi informado/)).toBeInTheDocument();
      expect(TestBed.inject(InformacoesState).informacoes()?.marcas).toEqual([]);
    });
  });
});
