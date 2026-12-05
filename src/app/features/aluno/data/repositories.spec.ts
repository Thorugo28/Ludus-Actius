import { TestBed } from '@angular/core/testing';
import { InformacoesRepository } from './informacoes.repository';
import { AlunoMockDb, CHAVE_MOCK_DB } from './mock/aluno-mock.db';
import { provideDadosDemo } from './mock/repositorios-mock';
import { RegistroRepository } from './registro.repository';
import { TreinoRepository } from './treino.repository';

describe('repositórios do aluno (modo demonstração)', () => {
  let treino: TreinoRepository;
  let registro: RegistroRepository;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: provideDadosDemo() });
    TestBed.inject(AlunoMockDb).latenciaMs = 0;
    treino = TestBed.inject(TreinoRepository);
    registro = TestBed.inject(RegistroRepository);
  });

  afterEach(() => vi.restoreAllMocks());

  it('devolve a semana atual com Dia 1…N e o dia de descanso', async () => {
    const semana = await treino.buscarSemanaAtual();
    expect(semana?.numero).toBe(3);
    expect(semana?.dias.map((d) => d.numero)).toEqual([1, 2, 3, 4, 5]);
    expect(semana?.dias.find((d) => d.descanso)?.status).toBe('descanso');
    expect(semana?.dias[0].status).toBe('concluido');
  });

  it('cobre 8 séries, "PC", faixa de reps e exercício só com nome', async () => {
    const dia2 = await treino.buscarDia('dia-2');
    const dia3 = await treino.buscarDia('dia-3');
    expect(dia3.exercicios[0].prescricao.seriesQtd).toBe(8);
    expect(dia2.exercicios.some((e) => e.prescricao.cargaTexto === 'PC')).toBe(true);
    expect(dia2.exercicios.some((e) => e.prescricao.nome === 'Cardio')).toBe(true);
  });

  it('dia inexistente vira NAO_ENCONTRADO', async () => {
    await expect(treino.buscarDia('nao-existe')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
  });

  it('grava série, exercício e feedback e persiste no navegador', async () => {
    await registro.salvarSerie('dia-3', 'dia-3-ex-2', {
      numero: 1,
      cargaKg: 105,
      cargaTexto: null,
      reps: 3,
      feita: true,
    });
    await registro.salvarExercicio('dia-3', 'dia-3-ex-3', {
      naoFeito: true,
      intervaloTexto: '1 min',
    });
    const fb = await registro.enviarFeedback('dia-3', {
      satisfacao: 5,
      dificuldade: 2,
      incomodo: false,
      ritmoOk: true,
      texto: 'ok',
    });
    expect(fb.enviadoEm).toBeTruthy();

    const dia = await treino.buscarDia('dia-3');
    expect(dia.exercicios[1].series[0]).toMatchObject({ cargaKg: 105, reps: 3, feita: true });
    expect(dia.exercicios[2]).toMatchObject({
      naoFeito: true,
      prescricao: { intervaloTexto: '1 min' },
    });
    expect(dia.feedback?.satisfacao).toBe(5);
    expect(localStorage.getItem(CHAVE_MOCK_DB)).toContain('dia-3-ex-2');

    await registro.removerSerie('dia-3', 'dia-3-ex-2', 1);
    expect((await treino.buscarDia('dia-3')).exercicios[1].series).toHaveLength(0);
  });

  it('dados lidos são cópias (o chamador não altera o banco)', async () => {
    const dia = await treino.buscarDia('dia-1');
    (dia.exercicios as unknown[]).length = 0;
    expect((await treino.buscarDia('dia-1')).exercicios.length).toBeGreaterThan(0);
  });

  it('escrever em dia inexistente falha', async () => {
    await expect(registro.removerSerie('x', 'y', 1)).rejects.toMatchObject({
      code: 'NAO_ENCONTRADO',
    });
  });

  it('sem internet falha com erro de conexão', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await expect(treino.buscarSemanaAtual()).rejects.toBeInstanceOf(TypeError);
  });

  it('reiniciar volta aos dados de exemplo', async () => {
    await registro.removerSerie('dia-1', 'dia-1-ex-1', 1);
    TestBed.inject(AlunoMockDb).reiniciar();
    expect((await treino.buscarDia('dia-1')).exercicios[0].series).toHaveLength(5);
  });

  it('informações trazem recomendações e E1RM', async () => {
    const info = await TestBed.inject(InformacoesRepository).buscar();
    expect(info.recomendacoes.length).toBeGreaterThan(0);
    expect(info.marcas.map((m) => m.levantamento)).toEqual(['agachamento', 'supino', 'terra']);
  });
});
