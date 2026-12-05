import { TestBed } from '@angular/core/testing';
import { provideAuthFake } from '@testing/auth-fake';
import { provideSupabaseFake } from '@testing/supabase-fake';
import {
  LinhaSemanaHistorico,
  dataLocal,
  grupoDo,
  paraMarca,
  paraRegistros,
  somarDias,
} from './evolucao.mapper';
import { EvolucaoRepository } from './evolucao.repository';
import { EvolucaoMockDb, provideEvolucaoDemo } from './mock/evolucao-mock.repository';

function serie(over: Record<string, unknown> = {}) {
  return {
    numero_serie: 1,
    carga_kg: 140,
    carga_texto: null,
    reps: 5,
    feita: true,
    origem: 'portal',
    registrado_em: '2026-11-03T21:15:00Z',
    ...over,
  };
}

function exercicio(over: Record<string, unknown> = {}) {
  return {
    id: 'ex-1',
    posicao: 1,
    nome_original: 'Agachamento.',
    nao_feito: false,
    series_qtd: 4,
    series_texto: null,
    reps_min: 5,
    reps_max: 5,
    reps_texto: null,
    carga_kg: null,
    carga_texto: null,
    rpe_min: 7,
    rpe_max: 8,
    exercicios: { id: 'cat-1', nome: 'Agachamento', levantamento_base: 'agachamento' },
    series_realizadas: [serie({ numero_serie: 2, carga_kg: 145 }), serie()],
    ...over,
  };
}

function semana(exs: unknown[], over: Record<string, unknown> = {}): LinhaSemanaHistorico {
  return {
    id: 'sem-1',
    numero: 2,
    data_inicio: '2026-11-02',
    ciclos: { nome: 'Base' },
    dias: [{ numero: 3, exercicios_prescritos: exs }],
    ...over,
  } as LinhaSemanaHistorico;
}

describe('evolucao.mapper', () => {
  it('datas', () => {
    expect(somarDias('2026-11-30', 2)).toBe('2026-12-02');
    expect(dataLocal(new Date(2026, 10, 3, 18).toISOString())).toBe('2026-11-03');
  });

  it('grupo: item do catálogo ou o nome normalizado', () => {
    expect(grupoDo(exercicio())).toEqual({
      chave: 'cat:cat-1',
      nome: 'Agachamento',
      levantamentoBase: 'agachamento',
    });
    expect(
      grupoDo(exercicio({ nome_original: ' Agachamento Barra Alta. ', exercicios: null })),
    ).toEqual({
      chave: 'nome:agachamento barra alta',
      nome: 'Agachamento Barra Alta.',
      levantamentoBase: null,
    });
    expect(
      grupoDo(exercicio({ exercicios: { id: 'c', nome: 'X', levantamento_base: 'outro' } }))
        .levantamentoBase,
    ).toBeNull();
  });

  it('registros: séries em ordem, só exercícios com registro, data do portal', () => {
    const [r, ...resto] = paraRegistros([
      semana([
        exercicio(),
        exercicio({ id: 'ex-2', series_realizadas: [serie({ carga_kg: null, reps: null })] }),
      ]),
    ]);
    expect(resto).toHaveLength(0);
    expect(r).toMatchObject({
      exercicioId: 'ex-1',
      semanaNumero: 2,
      cicloNome: 'Base',
      diaNumero: 3,
      data: dataLocal('2026-11-03T21:15:00Z'),
      prescricao: { rpeMin: 7, rpeMax: 8 },
    });
    expect(r.series.map((s) => s.cargaKg)).toEqual([140, 145]);
  });

  it('registro importado usa a data da semana + (Dia − 1); sem data, nula', () => {
    const importado = exercicio({ series_realizadas: [serie({ origem: 'importacao' })] });
    expect(paraRegistros([semana([importado])])[0].data).toBe('2026-11-04');
    expect(
      paraRegistros([semana([importado], { data_inicio: null, ciclos: null })])[0],
    ).toMatchObject({
      data: null,
      cicloNome: null,
    });
  });

  it('marca: E1RM resolvido; levantamento desconhecido é descartado', () => {
    const base = {
      id: 'm1',
      levantamento: 'agachamento',
      carga_kg: 170,
      reps: 4,
      e1rm_kg: null,
      data: '2026-11-01',
      origem: 'cabecalho',
      observacao: null,
      semanas: { numero: 1 },
    };
    expect(paraMarca(base)).toMatchObject({ e1rmKg: 190.6, semanaNumero: 1 });
    expect(paraMarca({ ...base, e1rm_kg: 200, semanas: null })).toMatchObject({
      e1rmKg: 200,
      semanaNumero: null,
    });
    expect(paraMarca({ ...base, levantamento: 'clean' })).toBeNull();
  });
});

describe('EvolucaoSupabaseRepository', () => {
  function repo() {
    const { fake, provider } = provideSupabaseFake();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provider] });
    return { fake, repo: TestBed.inject(EvolucaoRepository) };
  }

  it('aluno: só semanas publicadas (o RLS limita ao dele)', async () => {
    const { fake, repo: r } = repo();
    fake.responder('semanas', { data: [semana([exercicio()])] });
    fake.responder('marcas_1rm', {
      data: [
        {
          id: 'm1',
          levantamento: 'agachamento',
          carga_kg: 180,
          reps: 1,
          e1rm_kg: 180,
          data: '2026-11-01',
          origem: 'manual',
          observacao: 'ok',
          semanas: null,
        },
      ],
    });
    const dados = await r.buscar(null);
    expect(dados.registros).toHaveLength(1);
    expect(dados.marcas[0]).toMatchObject({ origem: 'manual', e1rmKg: 180 });
    expect(fake.ultima('semanas')?.metodos).toContainEqual(['not', ['publicada_em', 'is', null]]);
    expect(fake.ultima('marcas_1rm')?.metodos.some(([m]) => m === 'eq')).toBe(false);
  });

  it('treinador: filtra pelo aluno', async () => {
    const { fake, repo: r } = repo();
    fake.responder('semanas', { data: [] });
    fake.responder('marcas_1rm', { data: [] });
    await r.buscar('aluno-1');
    expect(fake.ultima('semanas')?.metodos).toContainEqual(['eq', ['aluno_id', 'aluno-1']]);
    expect(fake.ultima('marcas_1rm')?.metodos).toContainEqual(['eq', ['aluno_id', 'aluno-1']]);
  });

  it('aluno logado com id (treinador que também é aluno): publicadas e só dele', async () => {
    const { fake, provider } = provideSupabaseFake();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provider, provideAuthFake('treinador').provider],
    });
    fake.responder('semanas', { data: [] });
    fake.responder('marcas_1rm', { data: [] });
    await TestBed.inject(EvolucaoRepository).buscar(null);
    expect(fake.ultima('semanas')?.metodos).toContainEqual(['eq', ['aluno_id', 'mock-aluno']]);
    expect(fake.ultima('semanas')?.metodos).toContainEqual(['not', ['publicada_em', 'is', null]]);
    expect(fake.ultima('marcas_1rm')?.metodos).toContainEqual(['eq', ['aluno_id', 'mock-aluno']]);
  });

  it('erro do banco sobe', async () => {
    const { fake, repo: r } = repo();
    fake.responder('semanas', { error: { message: 'x', code: '42501' } });
    await expect(r.buscar(null)).rejects.toMatchObject({ code: '42501' });
    fake.responder('semanas', { data: [] });
    fake.responder('marcas_1rm', { error: { message: 'y', code: '500' } });
    await expect(r.buscar(null)).rejects.toMatchObject({ message: 'y' });
  });

  it('grava o E1RM manual (carga = E1RM, 1 rep) e apaga só marca manual', async () => {
    const { fake, repo: r } = repo();
    fake.responder('marcas_1rm', {
      data: {
        id: 'm9',
        levantamento: 'supino',
        carga_kg: 122.5,
        reps: 1,
        e1rm_kg: 122.5,
        data: '2026-12-01',
        origem: 'manual',
        observacao: null,
        semanas: null,
      },
    });
    const marca = await r.registrarMarca('aluno-1', {
      levantamento: 'supino',
      e1rmKg: 122.5,
      data: '2026-12-01',
      observacao: '  ',
    });
    expect(marca).toMatchObject({ id: 'm9', e1rmKg: 122.5 });
    const insert = fake.ultima('marcas_1rm')?.metodos.find(([m]) => m === 'insert');
    expect(insert?.[1][0]).toEqual({
      aluno_id: 'aluno-1',
      levantamento: 'supino',
      carga_kg: 122.5,
      reps: 1,
      e1rm_kg: 122.5,
      data: '2026-12-01',
      origem: 'manual',
      observacao: null,
    });

    fake.responder('marcas_1rm', {});
    await r.removerMarca('m9');
    expect(fake.ultima('marcas_1rm')?.metodos).toContainEqual(['eq', ['origem', 'manual']]);

    fake.responder('marcas_1rm', { error: { message: 'nope' } });
    await expect(r.removerMarca('m9')).rejects.toMatchObject({ message: 'nope' });
    await expect(
      r.registrarMarca('aluno-1', {
        levantamento: 'supino',
        e1rmKg: 1,
        data: '2026-12-01',
        observacao: null,
      }),
    ).rejects.toMatchObject({ message: 'nope' });
  });
});

describe('EvolucaoMockRepository', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: provideEvolucaoDemo() });
    TestBed.inject(EvolucaoMockDb).latenciaMs = 0;
  });

  it('tem 10 semanas de registros e marcas; grava e apaga marca manual', async () => {
    const r = TestBed.inject(EvolucaoRepository);
    const dados = await r.buscar('qualquer');
    expect(new Set(dados.registros.map((x) => x.semanaNumero)).size).toBe(10);
    const nova = await r.registrarMarca('a', {
      levantamento: 'terra',
      e1rmKg: 230,
      data: '2026-12-01',
      observacao: ' ',
    });
    expect(nova).toMatchObject({ origem: 'manual', observacao: null });
    await r.removerMarca(nova.id);
    expect((await r.buscar(null)).marcas.find((m) => m.id === nova.id)).toBeUndefined();
    await expect(
      r.registrarMarca('a', {
        levantamento: 'terra',
        e1rmKg: 0,
        data: '2026-12-01',
        observacao: null,
      }),
    ).rejects.toMatchObject({ code: 'DADOS_INVALIDOS' });
  });
});
