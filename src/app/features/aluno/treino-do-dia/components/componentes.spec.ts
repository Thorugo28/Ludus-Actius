import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { makeExercicioDoDia, makeFeedback, makeSerie } from '@testing/factories/treino.factories';
import { chaveDaSerie } from '../../data/fila-reenvio';
import { ExercicioCardComponent } from './exercicio-card.component';
import { FeedbackSessaoFormComponent } from './feedback-sessao-form.component';
import { SerieRowComponent } from './serie-row.component';

describe('SerieRowComponent', () => {
  async function montar(inputs: Record<string, unknown> = {}) {
    const alterada = vi.fn();
    await render(SerieRowComponent, {
      inputs: {
        serie: makeSerie({ numero: 2 }),
        nomeExercicio: 'Supino',
        sugestao: { cargaKg: 97.5, cargaTexto: null, reps: 5 },
        dicaRepeticoes: '5',
        ...inputs,
      },
      on: { alterada },
    });
    return alterada;
  }

  it('mostra a prescrição como dica e lê peso com vírgula', async () => {
    const alterada = await montar();
    const peso = screen.getByRole('textbox', { name: 'Peso da série 2 de Supino' });
    expect(peso).toHaveAttribute('placeholder', '97,5');
    expect(peso).toHaveAttribute('inputmode', 'decimal');
    await userEvent.type(peso, '100,5');
    expect(alterada).toHaveBeenLastCalledWith({ cargaKg: 100.5, cargaTexto: null });
    await userEvent.type(screen.getByRole('textbox', { name: /Repetições da série 2/ }), '6');
    expect(alterada).toHaveBeenLastCalledWith({ reps: 6 });
  });

  it('marcar feita numa série vazia registra o que foi prescrito', async () => {
    const alterada = await montar();
    await userEvent.click(screen.getByRole('button', { name: 'Série 2 de Supino feita' }));
    expect(alterada).toHaveBeenCalledWith({
      feita: true,
      cargaKg: 97.5,
      cargaTexto: null,
      reps: 5,
    });
  });

  it('marcar feita mantém o que o aluno já digitou e desmarcar só tira o "feita"', async () => {
    const alterada = await montar({ serie: makeSerie({ numero: 2, cargaKg: 90, reps: 4 }) });
    await userEvent.click(screen.getByRole('button', { name: /feita/ }));
    expect(alterada).toHaveBeenCalledWith({ feita: true });
  });

  it('desmarca uma série feita', async () => {
    const alterada = await montar({ serie: makeSerie({ numero: 2, feita: true, cargaKg: 90 }) });
    const botao = screen.getByRole('button', { name: /feita/ });
    expect(botao).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(botao);
    expect(alterada).toHaveBeenCalledWith({ feita: false });
  });

  it('mostra o estado do autosave com texto para leitor de tela', async () => {
    await montar({ status: 'pendente', sugestao: { cargaKg: null, cargaTexto: 'PC' } });
    expect(screen.getByText('Não enviado')).toHaveClass('visually-hidden');
    expect(screen.getByRole('textbox', { name: /Peso/ })).toHaveAttribute('placeholder', 'PC');
  });

  it('sem carga prescrita a dica é "kg"', async () => {
    await montar({ sugestao: {}, dicaRepeticoes: null, desabilitada: true });
    expect(screen.getByRole('textbox', { name: /Peso/ })).toHaveAttribute('placeholder', 'kg');
    expect(screen.getByRole('textbox', { name: /Repetições/ })).toHaveAttribute(
      'placeholder',
      'reps',
    );
    expect(screen.getByRole('textbox', { name: /Peso/ })).toBeDisabled();
  });
});

describe('ExercicioCardComponent', () => {
  it('mostra a prescrição somente leitura e uma linha por série', async () => {
    await render(ExercicioCardComponent, {
      inputs: {
        exercicio: makeExercicioDoDia({
          id: 'ex-1',
          nome: 'Agachamento',
          seriesQtd: 5,
          repsMin: 3,
          repsMax: 3,
          cargaKg: 150,
          rpeMin: 7,
          rpeMax: 7,
          equipamento: 'Cinto',
          intervaloTexto: '3 min',
        }),
      },
    });
    expect(screen.getByRole('heading', { name: 'Agachamento' })).toBeInTheDocument();
    expect(screen.getByText('5 × 3 · 150 kg · Cinto')).toBeInTheDocument();
    expect(screen.getByText('RPE 7')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /feita/ })).toHaveLength(5);
    expect(screen.getByRole('textbox', { name: 'Intervalo' })).toHaveValue('3 min');
  });

  it('só RPE mostra "carga pelo RPE"; faixa vira dica "6–10"', async () => {
    await render(ExercicioCardComponent, {
      inputs: {
        exercicio: makeExercicioDoDia({
          seriesQtd: 4,
          repsMin: 6,
          repsMax: 10,
          repsTexto: '6 a 10',
          cargaKg: null,
          rpeMin: 6,
          rpeMax: 7,
        }),
      },
    });
    expect(screen.getByText('4 × 6 a 10 · carga pelo RPE')).toBeInTheDocument();
    expect(screen.getByText('RPE 6–7')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox', { name: /Repetições/ })[0]).toHaveAttribute(
      'placeholder',
      '6–10',
    );
  });

  it('exercício só com nome mostra uma série', async () => {
    await render(ExercicioCardComponent, {
      inputs: {
        exercicio: makeExercicioDoDia({
          nome: 'Cardio',
          seriesQtd: null,
          repsMin: null,
          repsMax: null,
          cargaKg: null,
          rpeMin: null,
          rpeMax: null,
        }),
      },
    });
    expect(screen.queryByText(/×/)).toBeNull();
    expect(screen.getAllByRole('button', { name: /feita/ })).toHaveLength(1);
  });

  it('emite série alterada, adicionar, remover, não feito e intervalo', async () => {
    const serieAlterada = vi.fn();
    const serieAdicionada = vi.fn();
    const serieRemovida = vi.fn();
    const exercicioAlterado = vi.fn();
    await render(ExercicioCardComponent, {
      inputs: {
        exercicio: makeExercicioDoDia(
          { id: 'ex-1', seriesQtd: 1, seriesTexto: '1x5' },
          { series: [makeSerie({ numero: 2 })] },
        ),
        sync: { [chaveDaSerie('ex-1', 1)]: 'salvo' },
      },
      on: { serieAlterada, serieAdicionada, serieRemovida, exercicioAlterado },
    });
    expect(screen.getByText('Salvo')).toBeInTheDocument();
    await userEvent.type(screen.getAllByRole('textbox', { name: /Repetições/ })[0], '5');
    expect(serieAlterada).toHaveBeenCalledWith({
      exercicioId: 'ex-1',
      numero: 1,
      alteracao: { reps: 5 },
    });
    await userEvent.click(screen.getByRole('button', { name: /Adicionar série/ }));
    expect(serieAdicionada).toHaveBeenCalledWith('ex-1');
    await userEvent.click(screen.getByRole('button', { name: /Remover série 2/ }));
    expect(serieRemovida).toHaveBeenCalledWith({ exercicioId: 'ex-1', numero: 2 });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Não fiz este exercício' }));
    expect(exercicioAlterado).toHaveBeenCalledWith({
      exercicioId: 'ex-1',
      alteracao: { naoFeito: true },
    });
    await userEvent.type(screen.getByRole('textbox', { name: 'Intervalo' }), 'x');
    expect(exercicioAlterado).toHaveBeenLastCalledWith({
      exercicioId: 'ex-1',
      alteracao: { intervaloTexto: 'x' },
    });
    await userEvent.clear(screen.getByRole('textbox', { name: 'Intervalo' }));
    expect(exercicioAlterado).toHaveBeenLastCalledWith({
      exercicioId: 'ex-1',
      alteracao: { intervaloTexto: null },
    });
  });

  it('não feito desabilita as séries', async () => {
    await render(ExercicioCardComponent, {
      inputs: { exercicio: makeExercicioDoDia({}, { naoFeito: true }) },
    });
    for (const campo of screen.getAllByRole('textbox', { name: /Peso/ })) {
      expect(campo).toBeDisabled();
    }
    expect(screen.getByRole('button', { name: /Adicionar série/ })).toBeDisabled();
  });
});

describe('FeedbackSessaoFormComponent', () => {
  it('começa vazio, desabilitado, e envia as respostas', async () => {
    const enviar = vi.fn();
    await render(FeedbackSessaoFormComponent, { inputs: { numeroDia: 2 }, on: { enviar } });
    const botao = screen.getByRole('button', { name: 'Enviar feedback' });
    expect(botao).toBeDisabled();

    const satisfacao = screen.getByRole('group', { name: 'Satisfação geral com o treino' });
    await userEvent.click(within(satisfacao).getByRole('radio', { name: '4' }));
    const dificuldade = screen.getByRole('group', { name: 'Grau de dificuldade' });
    await userEvent.click(within(dificuldade).getByRole('radio', { name: '2' }));
    const incomodo = screen.getByRole('group', { name: 'Sentiu incômodo ou mal-estar?' });
    await userEvent.click(within(incomodo).getByRole('radio', { name: 'Não' }));
    const ritmo = screen.getByRole('group', { name: /dinâmica e o ritmo/ });
    await userEvent.click(within(ritmo).getByRole('radio', { name: 'Sim' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Comentário para o treinador' }),
      ' ok ',
    );
    await userEvent.click(botao);

    expect(enviar).toHaveBeenCalledWith({
      satisfacao: 4,
      dificuldade: 2,
      incomodo: false,
      ritmoOk: true,
      texto: 'ok',
    });
  });

  it('feedback já enviado vem preenchido e o botão vira "Atualizar"', async () => {
    await render(FeedbackSessaoFormComponent, {
      inputs: { numeroDia: 1, feedback: makeFeedback({ satisfacao: 5, texto: 'Pesado' }) },
    });
    expect(screen.getByRole('heading', { name: 'Feedback do Dia 1' })).toBeInTheDocument();
    expect(screen.getByText(/Enviado em/)).toBeInTheDocument();
    const satisfacao = screen.getByRole('group', { name: 'Satisfação geral com o treino' });
    expect(within(satisfacao).getByRole('radio', { name: '5' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Comentário para o treinador' })).toHaveValue(
      'Pesado',
    );
    expect(screen.getByRole('button', { name: 'Atualizar feedback' })).toBeEnabled();
  });

  it('mostra "Enviando…" e bloqueia o botão', async () => {
    await render(FeedbackSessaoFormComponent, {
      inputs: { numeroDia: 1, feedback: makeFeedback(), enviando: true },
    });
    expect(screen.getByRole('button', { name: 'Enviando…' })).toBeDisabled();
  });
});
