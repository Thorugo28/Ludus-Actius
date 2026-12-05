import { TestBed } from '@angular/core/testing';
import { provideAuthFake } from '@testing/auth-fake';
import { provideSupabaseFake, SupabaseFake } from '@testing/supabase-fake';
import {
  InformacoesRepository,
  marcasAtuais,
  separarRecomendacoes,
} from './informacoes.repository';
import { RegistroRepository } from './registro.repository';
import { LinhaDia } from '@shared/types/treino.mapper';
import { TreinoRepository } from './treino.repository';

function linhaDia(parcial: Partial<LinhaDia> = {}): LinhaDia {
  return {
    id: 'd1',
    semana_id: 's1',
    numero: 1,
    descanso: false,
    comentario_treinador: 'Comentário',
    exercicios_prescritos: [
      {
        id: 'e2',
        posicao: 2,
        nome_original: 'Supino Comp TNG ',
        series_qtd: 4,
        series_texto: null,
        reps_min: 6,
        reps_max: 10,
        reps_texto: '6 a 10',
        carga_kg: null,
        carga_texto: null,
        rpe_min: 6,
        rpe_max: 7,
        equipamento: null,
        intervalo_texto: null,
        nao_feito: false,
        series_realizadas: [
          { numero_serie: 2, carga_kg: 92.5, carga_texto: null, reps: 8, feita: true },
          { numero_serie: 1, carga_kg: 90, carga_texto: null, reps: 10, feita: true },
        ],
      },
      {
        id: 'e1',
        posicao: 1,
        nome_original: 'Agachamento',
        series_qtd: 5,
        series_texto: null,
        reps_min: 3,
        reps_max: 3,
        reps_texto: null,
        carga_kg: 150,
        carga_texto: null,
        rpe_min: 7,
        rpe_max: 7,
        equipamento: 'Cinto',
        intervalo_texto: '3 min',
        nao_feito: true,
        series_realizadas: [],
      },
    ],
    feedback_sessao: null,
    ...parcial,
  };
}

describe('repositórios do aluno (Supabase)', () => {
  let fake: SupabaseFake;

  beforeEach(() => {
    TestBed.resetTestingModule();
    const s = provideSupabaseFake();
    fake = s.fake;
    TestBed.configureTestingModule({ providers: [s.provider] });
  });

  describe('TreinoRepository', () => {
    it('lê a semana publicada mais recente e resume os dias em ordem', async () => {
      fake.responder('semanas', {
        data: {
          id: 's1',
          numero: 3,
          periodo: '01/12 a 07/12',
          ciclos: { nome: 'Bloco 2', objetivos: 'Subir o agachamento', total_semanas: 5 },
          dias: [
            linhaDia({ id: 'd2', numero: 2, exercicios_prescritos: [], descanso: true }),
            linhaDia(),
          ],
        },
      });
      const semana = await TestBed.inject(TreinoRepository).buscarSemanaAtual();
      expect(semana).toMatchObject({
        id: 's1',
        numero: 3,
        totalSemanas: 5,
        cicloNome: 'Bloco 2',
        objetivosCiclo: 'Subir o agachamento',
      });
      expect(semana?.dias.map((d) => [d.numero, d.status])).toEqual([
        [1, 'em-andamento'],
        [2, 'descanso'],
      ]);
      const metodos = fake.ultima('semanas')!.metodos.map(([m]) => m);
      expect(metodos).toEqual(['select', 'not', 'order', 'order', 'limit', 'maybeSingle']);
    });

    it('sem semana publicada devolve nulo; semana sem ciclo também funciona', async () => {
      fake.responder('semanas', { data: null });
      expect(await TestBed.inject(TreinoRepository).buscarSemanaAtual()).toBeNull();
      fake.responder('semanas', {
        data: { id: 's', numero: 1, periodo: null, ciclos: null, dias: [] },
      });
      expect(await TestBed.inject(TreinoRepository).buscarSemanaAtual()).toMatchObject({
        totalSemanas: null,
        cicloNome: null,
        dias: [],
      });
    });

    it('monta o dia com exercícios e séries ordenados e o feedback', async () => {
      fake.responder('dias', {
        data: linhaDia({
          feedback_sessao: {
            satisfacao: 4,
            dificuldade: 3,
            incomodo: false,
            ritmo_ok: true,
            texto: 'ok',
            enviado_em: '2026-12-01T22:40:00Z',
          },
        }),
      });
      const dia = await TestBed.inject(TreinoRepository).buscarDia('d1');
      expect(dia.exercicios.map((e) => e.prescricao.nome)).toEqual([
        'Agachamento',
        'Supino Comp TNG',
      ]);
      expect(dia.exercicios[0].naoFeito).toBe(true);
      expect(dia.exercicios[1].series.map((s) => s.numero)).toEqual([1, 2]);
      expect(dia.feedback).toMatchObject({
        satisfacao: 4,
        ritmoOk: true,
        enviadoEm: '2026-12-01T22:40:00Z',
      });
      expect(fake.ultima('dias')!.metodos).toContainEqual(['eq', ['id', 'd1']]);
    });

    it('feedback em lista (relação 1:N) também é lido', async () => {
      fake.responder('dias', {
        data: linhaDia({
          feedback_sessao: [
            {
              satisfacao: 2,
              dificuldade: 5,
              incomodo: true,
              ritmo_ok: false,
              texto: '',
              enviado_em: 'x',
            },
          ],
        }),
      });
      expect((await TestBed.inject(TreinoRepository).buscarDia('d1')).feedback?.incomodo).toBe(
        true,
      );
    });

    it('dia inexistente, id inválido ou de outro aluno vira NAO_ENCONTRADO', async () => {
      const repo = TestBed.inject(TreinoRepository);
      fake.responder('dias', { data: null });
      await expect(repo.buscarDia('x')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
      fake.responder('dias', {
        error: { code: '22P02', message: 'invalid input syntax for type uuid' },
      });
      await expect(repo.buscarDia('dia-3')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
    });

    it('erro do banco sobe para o estado tratar', async () => {
      const erro = { code: '42501', message: 'permission denied' };
      fake.responder('semanas', { error: erro });
      await expect(TestBed.inject(TreinoRepository).buscarSemanaAtual()).rejects.toBe(erro);
      fake.responder('dias', { error: erro });
      await expect(TestBed.inject(TreinoRepository).buscarDia('d')).rejects.toBe(erro);
    });
  });

  describe('RegistroRepository', () => {
    it('grava a série com upsert por exercício + número', async () => {
      await TestBed.inject(RegistroRepository).salvarSerie('d1', 'e1', {
        numero: 2,
        cargaKg: 102.5,
        cargaTexto: null,
        reps: 3,
        feita: true,
      });
      const [, [linha, opcoes]] = fake.ultima('series_realizadas')!.metodos[0] as [
        string,
        [Record<string, unknown>, unknown],
      ];
      expect(linha).toMatchObject({
        exercicio_prescrito_id: 'e1',
        numero_serie: 2,
        carga_kg: 102.5,
        reps: 3,
        feita: true,
        origem: 'portal',
      });
      expect(opcoes).toEqual({ onConflict: 'exercicio_prescrito_id,numero_serie' });
    });

    it('remove a série pelo par exercício + número', async () => {
      await TestBed.inject(RegistroRepository).removerSerie('d1', 'e1', 3);
      expect(fake.ultima('series_realizadas')!.metodos).toEqual([
        ['delete', []],
        ['eq', ['exercicio_prescrito_id', 'e1']],
        ['eq', ['numero_serie', 3]],
      ]);
    });

    it('"não fiz" e intervalo vão pela função registrar_exercicio', async () => {
      const repo = TestBed.inject(RegistroRepository);
      await repo.salvarExercicio('d1', 'e1', { naoFeito: true });
      expect(fake.ultima('rpc:registrar_exercicio')!.metodos[0][1][0]).toEqual({
        p_exercicio_prescrito_id: 'e1',
        p_nao_feito: true,
        p_intervalo_texto: undefined,
        p_alterar_intervalo: false,
      });
      await repo.salvarExercicio('d1', 'e1', { intervaloTexto: null });
      expect(fake.ultima('rpc:registrar_exercicio')!.metodos[0][1][0]).toMatchObject({
        p_alterar_intervalo: true,
      });
    });

    it('envia o feedback e devolve a hora do servidor', async () => {
      fake.responder('feedback_sessao', {
        data: {
          satisfacao: 5,
          dificuldade: 2,
          incomodo: false,
          ritmo_ok: null,
          texto: 'ok',
          enviado_em: '2026-12-03T23:00:00Z',
        },
      });
      const salvo = await TestBed.inject(RegistroRepository).enviarFeedback('d1', {
        satisfacao: 5,
        dificuldade: 2,
        incomodo: false,
        ritmoOk: null,
        texto: 'ok',
      });
      expect(salvo.enviadoEm).toBe('2026-12-03T23:00:00Z');
      expect(fake.ultima('feedback_sessao')!.metodos[0][1][1]).toEqual({ onConflict: 'dia_id' });
    });

    it('falhas de escrita sobem (a fila de reenvio decide)', async () => {
      const repo = TestBed.inject(RegistroRepository);
      const erro = { code: '42501' };
      fake.responder('series_realizadas', { error: erro });
      fake.responder('rpc:registrar_exercicio', { error: erro });
      fake.responder('feedback_sessao', { error: erro });
      const serie = { numero: 1, cargaKg: null, cargaTexto: null, reps: null, feita: false };
      await expect(repo.salvarSerie('d', 'e', serie)).rejects.toBe(erro);
      await expect(repo.removerSerie('d', 'e', 1)).rejects.toBe(erro);
      await expect(repo.salvarExercicio('d', 'e', {})).rejects.toBe(erro);
      await expect(
        repo.enviarFeedback('d', {
          satisfacao: null,
          dificuldade: null,
          incomodo: null,
          ritmoOk: null,
          texto: '',
        }),
      ).rejects.toBe(erro);
    });
  });

  describe('InformacoesRepository', () => {
    it('prefere a recomendação do aluno e pega a marca mais recente de cada levantamento', async () => {
      fake.responder('conteudo_referencia', {
        data: [
          { aluno_id: null, conteudo: 'Geral' },
          { aluno_id: 'a1', conteudo: '1- Respeite o RPE\n\n2) Aqueça antes' },
        ],
      });
      fake.responder('marcas_1rm', {
        data: [
          { levantamento: 'terra', carga_kg: 220, reps: 1, e1rm_kg: null },
          { levantamento: 'agachamento', carga_kg: 200, reps: 1, e1rm_kg: 200 },
          { levantamento: 'agachamento', carga_kg: 190, reps: 1, e1rm_kg: 190 },
        ],
      });
      const info = await TestBed.inject(InformacoesRepository).buscar();
      expect(info.recomendacoes).toEqual(['Respeite o RPE', 'Aqueça antes']);
      expect(info.marcas).toEqual([
        { levantamento: 'agachamento', cargaKg: 200, reps: 1, e1rmKg: 200 },
        { levantamento: 'terra', cargaKg: 220, reps: 1, e1rmKg: 220 },
      ]);
    });

    it('sem conteúdo devolve listas vazias; erro sobe', async () => {
      expect(await TestBed.inject(InformacoesRepository).buscar()).toEqual({
        recomendacoes: [],
        marcas: [],
      });
      fake.responder('marcas_1rm', { error: { code: 'x' } });
      await expect(TestBed.inject(InformacoesRepository).buscar()).rejects.toEqual({ code: 'x' });
      fake.responder('marcas_1rm', {});
      fake.responder('conteudo_referencia', { error: { code: 'y' } });
      await expect(TestBed.inject(InformacoesRepository).buscar()).rejects.toEqual({ code: 'y' });
    });

    it('funções puras de apoio', () => {
      expect(separarRecomendacoes('a\r\n 3 - b ')).toEqual(['a', 'b']);
      expect(marcasAtuais([])).toEqual([]);
    });
  });
});

describe('repositórios do aluno com o id do aluno logado (treinador que também é aluno)', () => {
  let fake: SupabaseFake;

  beforeEach(() => {
    TestBed.resetTestingModule();
    const s = provideSupabaseFake();
    fake = s.fake;
    TestBed.configureTestingModule({
      providers: [s.provider, provideAuthFake('treinador').provider],
    });
  });

  it('semana atual filtra pelo aluno', async () => {
    fake.responder('semanas', { data: null });
    await TestBed.inject(TreinoRepository).buscarSemanaAtual();
    expect(fake.ultima('semanas')!.metodos).toContainEqual(['eq', ['aluno_id', 'mock-aluno']]);
  });

  it('informações: recomendações pela função do banco e marcas só do aluno', async () => {
    fake.responder('rpc:recomendacoes_do_aluno', { data: '1- Respeite o RPE' });
    fake.responder('marcas_1rm', {
      data: [{ levantamento: 'supino', carga_kg: 120, reps: 1, e1rm_kg: 120 }],
    });
    const info = await TestBed.inject(InformacoesRepository).buscar();
    expect(info.recomendacoes).toEqual(['Respeite o RPE']);
    expect(info.marcas).toHaveLength(1);
    expect(fake.ultima('rpc:recomendacoes_do_aluno')!.metodos[0]).toEqual([
      'rpc',
      [{ p_aluno_id: 'mock-aluno' }],
    ]);
    expect(fake.ultima('marcas_1rm')!.metodos).toContainEqual(['eq', ['aluno_id', 'mock-aluno']]);

    fake.responder('rpc:recomendacoes_do_aluno', { data: null });
    fake.responder('marcas_1rm', { data: [] });
    expect(await TestBed.inject(InformacoesRepository).buscar()).toEqual({
      recomendacoes: [],
      marcas: [],
    });
    fake.responder('rpc:recomendacoes_do_aluno', { error: { code: 'x' } });
    await expect(TestBed.inject(InformacoesRepository).buscar()).rejects.toBeTruthy();
  });
});
