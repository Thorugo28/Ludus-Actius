import { TestBed } from '@angular/core/testing';
import { isAppError } from '@core/errors/app-error';
import { SupabaseFake, provideSupabaseFake } from '@testing/supabase-fake';
import { AlunosRepository } from './alunos.repository';
import { ImportacaoRepository } from './importacao.repository';
import { PedidoImportacao } from './importacao.types';
import {
  ImportacaoMockRepository,
  TreinadorMockDb,
  provideDadosTreinadorDemo,
} from './mock/repositorios-treinador-mock';
import { AlunosMockRepository } from './mock/repositorios-treinador-mock';

const pedido: PedidoImportacao = {
  alunoId: 'a1',
  arquivoNome: 'p.xlsx',
  dados: { semanas: [] },
  bruto: { abas: [] },
};

describe('repositórios do treinador (Supabase)', () => {
  let fake: SupabaseFake;

  beforeEach(() => {
    const s = provideSupabaseFake();
    fake = s.fake;
    TestBed.configureTestingModule({ providers: [s.provider] });
  });

  it('busca o aluno', async () => {
    fake.responder('alunos', {
      data: { id: 'a1', nome: 'Aluno', email_convite: 'a@x.test', categoria: null, ativo: true },
    });
    const aluno = await TestBed.inject(ImportacaoRepository).buscarAluno('a1');
    expect(aluno).toEqual({
      id: 'a1',
      nome: 'Aluno',
      email: 'a@x.test',
      categoria: null,
      ativo: true,
    });
    expect(fake.ultima('alunos')?.metodos).toContainEqual(['eq', ['id', 'a1']]);
  });

  it('aluno inexistente ou id inválido vira NAO_ENCONTRADO', async () => {
    const repo = TestBed.inject(ImportacaoRepository);
    fake.responder(
      'alunos',
      { data: null },
      { data: null, error: { code: '22P02', message: 'uuid' } },
    );
    await expect(repo.buscarAluno('x')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
    await expect(repo.buscarAluno('x')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
  });

  it('erro do banco ao buscar aluno sobe', async () => {
    fake.responder('alunos', { error: { code: '42501', message: 'x' } });
    await expect(TestBed.inject(ImportacaoRepository).buscarAluno('a1')).rejects.toMatchObject({
      code: '42501',
    });
  });

  it('lista os ciclos com a contagem de semanas', async () => {
    fake.responder('ciclos', {
      data: [
        {
          id: 'c2',
          nome: null,
          data_inicio: '2026-11-23',
          criado_em: 'x',
          semanas: [{ count: 2 }],
        },
        { id: 'c1', nome: 'Base', data_inicio: null, criado_em: 'y', semanas: [] },
      ],
    });
    const ciclos = await TestBed.inject(ImportacaoRepository).listarCiclos('a1');
    expect(ciclos.map((c) => [c.id, c.qtdSemanas])).toEqual([
      ['c2', 2],
      ['c1', 0],
    ]);
    fake.responder('ciclos', { error: { message: 'falhou' } });
    await expect(TestBed.inject(ImportacaoRepository).listarCiclos('a1')).rejects.toBeTruthy();
  });

  it('simular chama a RPC sem o bruto; aplicar manda bruto e confirmação', async () => {
    const repo = TestBed.inject(ImportacaoRepository);
    fake.responder('rpc:aplicar_importacao', { data: { simulacao: true, semanas: [] } });
    expect((await repo.simular(pedido)).simulacao).toBe(true);
    expect(fake.ultima('rpc:aplicar_importacao')?.metodos[0][1][0]).toMatchObject({
      p_aluno_id: 'a1',
      p_simular: true,
      p_bruto: undefined,
      p_confirmar_conflitos: false,
    });

    fake.responder('rpc:aplicar_importacao', { data: { simulacao: false } });
    await repo.aplicar(pedido, true);
    expect(fake.ultima('rpc:aplicar_importacao')?.metodos[0][1][0]).toMatchObject({
      p_simular: false,
      p_bruto: { abas: [] },
      p_confirmar_conflitos: true,
    });
  });

  it('conflito não confirmado vira AppError CONFLITO com a mensagem do banco', async () => {
    fake.responder('rpc:aplicar_importacao', {
      error: { code: 'P0001', hint: 'CONFLITO_IMPORTACAO', message: 'Confirme.' },
    });
    const erro = await TestBed.inject(ImportacaoRepository)
      .aplicar(pedido, false)
      .catch((e: unknown) => e);
    expect(isAppError(erro)).toBe(true);
    expect(erro).toMatchObject({ code: 'CONFLITO', userMessage: 'Confirme.' });

    fake.responder('rpc:aplicar_importacao', { error: { code: '42501', message: 'não' } });
    await expect(TestBed.inject(ImportacaoRepository).aplicar(pedido, false)).rejects.toMatchObject(
      { code: '42501' },
    );
  });

  it('lista os alunos pela view do painel', async () => {
    fake.responder('alunos_painel', {
      data: [
        {
          id: 'a1',
          nome: 'Aluno',
          email_convite: 'a@x.test',
          categoria: '83kg',
          peso_corporal: '82.40',
          observacoes: null,
          ativo: false,
          vinculado: true,
          desativado_em: '2026-11-01T00:00:00Z',
          criado_em: '2026-10-01T00:00:00Z',
          ultimo_treino: null,
          semanas_sem_feedback: 2,
          ultimo_incomodo: null,
          ultima_semana_id: 's9',
          ultima_semana_numero: 9,
        },
      ],
    });
    const [a] = await TestBed.inject(AlunosRepository).listar();
    expect(a).toMatchObject({
      id: 'a1',
      email: 'a@x.test',
      pesoCorporal: 82.4,
      ativo: false,
      vinculado: true,
      semanasSemFeedback: 2,
      ultimaSemana: { id: 's9', numero: 9 },
    });
    fake.responder('alunos_painel', { error: { message: 'x' } });
    await expect(TestBed.inject(AlunosRepository).listar()).rejects.toBeTruthy();
  });
});

describe('repositórios do treinador (demonstração)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    TestBed.configureTestingModule({ providers: [provideDadosTreinadorDemo()] });
  });
  afterEach(() => vi.useRealTimers());

  const dados = (publicar: boolean, cicloId: string | null = null) => ({
    ciclo: { id: cicloId },
    recomendacoes: null,
    semanas: [
      {
        numero: 1,
        aba: 'Planilha 1',
        publicar,
        dias: [{ feedback: { texto: 'ok' }, exercicios: [{ series: [{}, {}] }, { series: [] }] }],
      },
    ],
  });

  it('troca os repositórios pelos de mock', () => {
    expect(TestBed.inject(ImportacaoRepository)).toBeInstanceOf(ImportacaoMockRepository);
    expect(TestBed.inject(AlunosRepository)).toBeInstanceOf(AlunosMockRepository);
  });

  it('simula, aplica e reimporta sem duplicar', async () => {
    const repo = TestBed.inject(ImportacaoRepository);
    const p = { ...pedido, alunoId: 'aluno-novo', dados: dados(true) };
    const previa = await repo.simular(p);
    expect(previa.semanas[0]).toMatchObject({
      acao: 'criada',
      exerciciosCriados: 2,
      seriesImportadas: 2,
      feedbacksImportados: 1,
    });

    const aplicado = await repo.aplicar(p, false);
    expect(aplicado).toMatchObject({ simulacao: false, cicloCriado: true });
    const ciclos = await repo.listarCiclos('aluno-novo');
    expect(ciclos).toHaveLength(1);

    const de_novo = await repo.simular({ ...p, dados: dados(true, ciclos[0].id) });
    expect(de_novo.semanas[0]).toMatchObject({
      acao: 'atualizada',
      exerciciosIguais: 2,
      publicadaAgora: false,
      publicada: true,
    });
    await repo.aplicar({ ...p, dados: dados(true, ciclos[0].id) }, false);
    expect(TestBed.inject(TreinadorMockDb).semanas.get('aluno-novo')).toHaveLength(1);
  });

  it('aluno desativado: não publica e avisa', async () => {
    const r = await TestBed.inject(ImportacaoRepository).simular({
      ...pedido,
      alunoId: 'aluno-inativo',
      dados: dados(true),
    });
    expect(r.semanas[0].publicada).toBe(false);
    expect(r.avisos).toHaveLength(1);
  });

  it('aluno desconhecido', async () => {
    await expect(TestBed.inject(ImportacaoRepository).buscarAluno('x')).rejects.toMatchObject({
      code: 'NAO_ENCONTRADO',
    });
    expect((await TestBed.inject(ImportacaoRepository).buscarAluno('aluno-demo')).nome).toBe(
      'Aluno Demo',
    );
    expect(await TestBed.inject(AlunosRepository).listar()).toHaveLength(4);
  });
});
