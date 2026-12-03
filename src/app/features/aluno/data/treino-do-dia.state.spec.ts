import { TestBed } from '@angular/core/testing';
import { ToastService } from '@core/overlay/toast.service';
import { makeDia, makeExercicioDoDia, makeSemanaAtual } from '@testing/factories/treino.factories';
import { FilaReenvio, chaveDaSerie, chaveDoExercicio } from './fila-reenvio';
import { RegistroRepository } from './registro.repository';
import { SemanaState } from './semana.state';
import { DEBOUNCE_AUTOSAVE_MS, TreinoDoDiaState } from './treino-do-dia.state';
import { TreinoRepository } from './treino.repository';

const SEM_REDE = new TypeError('Failed to fetch');

describe('TreinoDoDiaState', () => {
  let state: TreinoDoDiaState;
  let registro: {
    salvarSerie: ReturnType<typeof vi.fn>;
    removerSerie: ReturnType<typeof vi.fn>;
    salvarExercicio: ReturnType<typeof vi.fn>;
    enviarFeedback: ReturnType<typeof vi.fn>;
  };
  let toast: {
    sucesso: ReturnType<typeof vi.fn>;
    erro: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };
  let fila: FilaReenvio;

  const dia = makeDia({
    exercicios: [makeExercicioDoDia({ id: 'ex-1', seriesQtd: 2 })],
  });

  beforeEach(async () => {
    localStorage.clear();
    vi.useFakeTimers();
    registro = {
      salvarSerie: vi.fn().mockResolvedValue(undefined),
      removerSerie: vi.fn().mockResolvedValue(undefined),
      salvarExercicio: vi.fn().mockResolvedValue(undefined),
      enviarFeedback: vi.fn(async (_id: string, f: object) => ({
        ...f,
        enviadoEm: '2026-12-03T12:00:00Z',
      })),
    };
    toast = { sucesso: vi.fn(), erro: vi.fn(), info: vi.fn() };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: RegistroRepository, useValue: registro },
        {
          provide: TreinoRepository,
          useValue: {
            buscarDia: vi.fn().mockResolvedValue(dia),
            buscarSemanaAtual: vi.fn().mockResolvedValue(makeSemanaAtual()),
          },
        },
        { provide: ToastService, useValue: toast },
      ],
    });
    state = TestBed.inject(TreinoDoDiaState);
    fila = TestBed.inject(FilaReenvio);
    await state.carregar('dia-1');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('atualiza na hora e salva depois do debounce, uma vez por série', async () => {
    state.alterarSerie('ex-1', 1, { cargaKg: 100 });
    state.alterarSerie('ex-1', 1, { reps: 5 });
    expect(state.dia()?.exercicios[0].series[0]).toMatchObject({ cargaKg: 100, reps: 5 });
    expect(state.sync()[chaveDaSerie('ex-1', 1)]).toBe('salvando');
    expect(registro.salvarSerie).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(DEBOUNCE_AUTOSAVE_MS);
    expect(registro.salvarSerie).toHaveBeenCalledTimes(1);
    expect(registro.salvarSerie).toHaveBeenCalledWith(
      'dia-1',
      'ex-1',
      expect.objectContaining({ numero: 1, cargaKg: 100, reps: 5 }),
    );
    expect(state.sync()[chaveDaSerie('ex-1', 1)]).toBe('salvo');
    expect(fila.tamanho()).toBe(0);
  });

  it('atualiza o resumo do dia na semana', async () => {
    const semana = TestBed.inject(SemanaState);
    await semana.carregar();
    state.alterarSerie('ex-1', 1, { feita: true });
    expect(semana.dias()[0].status).toBe('em-andamento');
  });

  it('sem conexão deixa pendente, avisa uma vez e reenvia quando a internet volta', async () => {
    registro.salvarSerie.mockRejectedValue(SEM_REDE);
    state.alterarSerie('ex-1', 1, { reps: 5 });
    state.alterarSerie('ex-1', 2, { reps: 4 });
    await vi.advanceTimersByTimeAsync(DEBOUNCE_AUTOSAVE_MS);

    expect(state.sync()[chaveDaSerie('ex-1', 1)]).toBe('pendente');
    expect(state.naoEnviados()).toBe(2);
    expect(toast.info).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('la.aluno.fila')).toContain('ex-1');

    registro.salvarSerie.mockResolvedValue(undefined);
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(state.naoEnviados()).toBe(0);
    expect(fila.tamanho()).toBe(0);
  });

  it('erro que não é de conexão mostra a mensagem', async () => {
    registro.salvarExercicio.mockRejectedValue({ code: '42501', message: 'rls' });
    state.alterarExercicio('ex-1', { naoFeito: true });
    await vi.advanceTimersByTimeAsync(DEBOUNCE_AUTOSAVE_MS);
    expect(toast.erro).toHaveBeenCalledWith('Você não tem permissão para fazer isso.');
    expect(state.sync()[chaveDoExercicio('ex-1')]).toBe('pendente');
  });

  it('ao carregar reaplica e reenvia o que ficou na fila', async () => {
    fila.colocar({
      tipo: 'serie',
      diaId: 'dia-1',
      exercicioId: 'ex-1',
      serie: { numero: 2, cargaKg: 90, cargaTexto: null, reps: 3, feita: true },
    });
    registro.salvarSerie.mockRejectedValueOnce(SEM_REDE);
    await state.carregar('dia-1');
    expect(state.dia()?.exercicios[0].series[0]).toMatchObject({ numero: 2, cargaKg: 90 });
    await vi.advanceTimersByTimeAsync(0);
    expect(state.naoEnviados()).toBe(1);

    await state.reenviar();
    expect(state.naoEnviados()).toBe(0);
    expect(registro.salvarSerie).toHaveBeenCalledTimes(2);
  });

  it('adiciona série extra só na tela e remove com envio', async () => {
    state.adicionarSerie('ex-1');
    expect(state.dia()?.exercicios[0].series.map((s) => s.numero)).toEqual([3]);
    expect(fila.tamanho()).toBe(0);
    state.adicionarSerie('nao-existe');

    state.removerSerie('ex-1', 3);
    await vi.advanceTimersByTimeAsync(DEBOUNCE_AUTOSAVE_MS);
    expect(registro.removerSerie).toHaveBeenCalledWith('dia-1', 'ex-1', 3);
    expect(state.dia()?.exercicios[0].series).toHaveLength(0);
  });

  it('salva o exercício com o estado completo (não feito + intervalo)', async () => {
    state.alterarExercicio('ex-1', { naoFeito: true });
    state.alterarExercicio('ex-1', { intervaloTexto: '2 min' });
    await vi.advanceTimersByTimeAsync(DEBOUNCE_AUTOSAVE_MS);
    expect(registro.salvarExercicio).toHaveBeenCalledTimes(1);
    expect(registro.salvarExercicio).toHaveBeenCalledWith('dia-1', 'ex-1', {
      naoFeito: true,
      intervaloTexto: '2 min',
    });
  });

  it('envia o feedback e avisa', async () => {
    const ok = await state.enviarFeedback({
      satisfacao: 5,
      dificuldade: 3,
      incomodo: false,
      ritmoOk: true,
      texto: 'bom',
    });
    expect(ok).toBe(true);
    expect(state.dia()?.feedback?.enviadoEm).toBe('2026-12-03T12:00:00Z');
    expect(toast.sucesso).toHaveBeenCalledWith('Feedback enviado');
    expect(state.enviandoFeedback()).toBe(false);
  });

  it('feedback sem conexão avisa e devolve false', async () => {
    registro.enviarFeedback.mockRejectedValue(SEM_REDE);
    const fb = { satisfacao: 5, dificuldade: 3, incomodo: false, ritmoOk: true, texto: '' };
    expect(await state.enviarFeedback(fb)).toBe(false);
    expect(toast.erro).toHaveBeenCalledWith(expect.stringContaining('Sem conexão'));
    registro.enviarFeedback.mockRejectedValue({ status: 500 });
    expect(await state.enviarFeedback(fb)).toBe(false);
    expect(toast.erro).toHaveBeenLastCalledWith(
      'O servidor teve um problema. Tente de novo em instantes.',
    );
  });
});
