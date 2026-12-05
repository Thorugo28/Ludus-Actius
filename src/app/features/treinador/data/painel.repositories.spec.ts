import { TestBed } from '@angular/core/testing';
import { SupabaseFake, provideSupabaseFake } from '@testing/supabase-fake';
import { AcompanhamentoRepository, paraAjusteLinha } from './acompanhamento.repository';
import { AlunosRepository, paraLinhaAluno } from './alunos.repository';
import { TreinadorMockDb, provideDadosTreinadorDemo } from './mock/repositorios-treinador-mock';
import { DadosAluno, situacaoDo } from './painel.types';

const linhaPainel = (p: Record<string, unknown> = {}) => ({
  id: 'a1',
  nome: 'Aluno',
  email_convite: 'a@x.test',
  categoria: null,
  peso_corporal: null,
  observacoes: null,
  ativo: true,
  vinculado: false,
  desativado_em: null,
  criado_em: 'x',
  ultimo_treino: null,
  semanas_sem_feedback: null,
  ultimo_incomodo: null,
  ultima_semana_id: null,
  ultima_semana_numero: null,
  ...p,
});

const dados: DadosAluno = {
  nome: '  Nova  ',
  email: ' Nova@Exemplo.TEST ',
  categoria: ' ',
  pesoCorporal: 60.5,
  observacoes: 'obs',
};

const linhaDia = {
  id: 'd1',
  semana_id: 's1',
  numero: 1,
  descanso: false,
  comentario_treinador: 'c',
  exercicios_prescritos: [
    {
      id: 'e1',
      posicao: 1,
      nome_original: 'Agachamento ',
      series_qtd: 3,
      series_texto: null,
      reps_min: 5,
      reps_max: 5,
      reps_texto: null,
      carga_kg: 100,
      carga_texto: null,
      rpe_min: 7,
      rpe_max: 7,
      equipamento: null,
      intervalo_texto: null,
      video_url: 'https://v',
      nao_feito: false,
      series_realizadas: [
        { numero_serie: 1, carga_kg: 100, carga_texto: null, reps: 5, feita: true },
      ],
    },
  ],
  feedback_sessao: null,
};

describe('repositórios do painel (Supabase)', () => {
  let fake: SupabaseFake;

  beforeEach(() => {
    const s = provideSupabaseFake();
    fake = s.fake;
    TestBed.configureTestingModule({ providers: [s.provider] });
  });

  describe('AlunosRepository', () => {
    it('normaliza o formulário para a tabela', () => {
      expect(paraLinhaAluno(dados)).toEqual({
        nome: 'Nova',
        email_convite: 'nova@exemplo.test',
        categoria: null,
        peso_corporal: 60.5,
        observacoes: 'obs',
      });
    });

    it('busca um aluno; inexistente ou id inválido vira NAO_ENCONTRADO', async () => {
      const repo = TestBed.inject(AlunosRepository);
      fake.responder('alunos_painel', { data: linhaPainel() });
      expect(await repo.buscar('a1')).toMatchObject({
        id: 'a1',
        semanasSemFeedback: 0,
        ultimaSemana: null,
      });
      expect(fake.ultima('alunos_painel')?.metodos).toContainEqual(['eq', ['id', 'a1']]);
      fake.responder('alunos_painel', { data: null }, { error: { code: '22P02' } });
      await expect(repo.buscar('x')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
      await expect(repo.buscar('x')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
      fake.responder('alunos_painel', { error: { code: '42501' } });
      await expect(repo.buscar('x')).rejects.toMatchObject({ code: '42501' });
    });

    it('convida: insere e devolve a linha do painel', async () => {
      const repo = TestBed.inject(AlunosRepository);
      fake.responder('alunos', { data: { id: 'n1' } });
      fake.responder('alunos_painel', { data: linhaPainel({ id: 'n1', nome: 'Nova' }) });
      expect((await repo.convidar(dados)).id).toBe('n1');
      expect(fake.ultima('alunos')?.metodos[0]).toEqual(['insert', [paraLinhaAluno(dados)]]);
    });

    it('e-mail repetido vira CONFLITO com mensagem clara', async () => {
      fake.responder('alunos', { error: { code: '23505', message: 'duplicate' } });
      await expect(TestBed.inject(AlunosRepository).convidar(dados)).rejects.toMatchObject({
        code: 'CONFLITO',
        userMessage: 'Já existe um aluno com este e-mail Google.',
      });
      fake.responder('alunos', { error: { code: '42501' } });
      await expect(TestBed.inject(AlunosRepository).alterar('a1', dados)).rejects.toMatchObject({
        code: '42501',
      });
    });

    it('altera e desativa', async () => {
      const repo = TestBed.inject(AlunosRepository);
      fake.responder('alunos', { data: null });
      fake.responder('alunos_painel', { data: linhaPainel({ ativo: false }) });
      await repo.alterar('a1', dados);
      expect(fake.ultima('alunos')?.metodos).toContainEqual(['eq', ['id', 'a1']]);
      expect((await repo.definirAtivo('a1', false)).ativo).toBe(false);
      expect(fake.ultima('alunos')?.metodos[0]).toEqual(['update', [{ ativo: false }]]);
      fake.responder('alunos', { error: { code: '42501' } });
      await expect(repo.definirAtivo('a1', true)).rejects.toMatchObject({ code: '42501' });
    });
  });

  describe('AcompanhamentoRepository', () => {
    it('agrupa as semanas por ciclo (soltas no fim) e resume registros', async () => {
      fake.responder('ciclos', {
        data: [{ id: 'c1', nome: 'Base', objetivos: 'X', data_inicio: null, criado_em: 'y' }],
      });
      fake.responder('semanas', {
        data: [
          {
            id: 's2',
            ciclo_id: 'c1',
            numero: 2,
            rotulo_aba: null,
            periodo: null,
            data_inicio: null,
            publicada_em: 'p',
            dias: [
              {
                descanso: false,
                feedback_sessao: { incomodo: true },
                exercicios_prescritos: [],
              },
              {
                descanso: false,
                feedback_sessao: [],
                exercicios_prescritos: [{ series_realizadas: [{ numero_serie: 1 }] }],
              },
              { descanso: false, feedback_sessao: null, exercicios_prescritos: [] },
              { descanso: true, feedback_sessao: null, exercicios_prescritos: [] },
            ],
          },
          {
            id: 's9',
            ciclo_id: null,
            numero: 9,
            rotulo_aba: null,
            periodo: null,
            data_inicio: null,
            publicada_em: null,
            dias: [],
          },
        ],
      });
      const ciclos = await TestBed.inject(AcompanhamentoRepository).listarCiclos('a1');
      expect(ciclos.map((c) => [c.id, c.semanas.map((s) => s.id)])).toEqual([
        ['c1', ['s2']],
        [null, ['s9']],
      ]);
      expect(ciclos[0].semanas[0]).toMatchObject({
        diasDeTreino: 3,
        diasComRegistro: 2,
        feedbacks: 1,
        incomodo: true,
      });
      fake.responder('ciclos', { error: { code: '42501' } });
      await expect(
        TestBed.inject(AcompanhamentoRepository).listarCiclos('a1'),
      ).rejects.toBeTruthy();
      fake.responder('ciclos', { data: [] });
      fake.responder('semanas', { error: { code: '42501' } });
      await expect(
        TestBed.inject(AcompanhamentoRepository).listarCiclos('a1'),
      ).rejects.toBeTruthy();
    });

    it('marca mais recente de cada levantamento', async () => {
      fake.responder('marcas_1rm', {
        data: [
          { levantamento: 'supino', carga_kg: '120', reps: 3, e1rm_kg: null, data: '2026-12-01' },
          { levantamento: 'supino', carga_kg: '110', reps: 1, e1rm_kg: '110', data: '2026-11-01' },
          { levantamento: 'terra', carga_kg: '200', reps: 1, e1rm_kg: '200', data: '2026-11-01' },
        ],
      });
      const marcas = await TestBed.inject(AcompanhamentoRepository).listarMarcas('a1');
      expect(marcas).toEqual([
        { levantamento: 'supino', cargaKg: 120, reps: 3, e1rmKg: null, data: '2026-12-01' },
        { levantamento: 'terra', cargaKg: 200, reps: 1, e1rmKg: 200, data: '2026-11-01' },
      ]);
      fake.responder('marcas_1rm', { error: { code: 'x' } });
      await expect(
        TestBed.inject(AcompanhamentoRepository).listarMarcas('a1'),
      ).rejects.toBeTruthy();
    });

    it('feedbacks recentes filtrados pelo aluno', async () => {
      fake.responder('feedback_sessao', {
        data: [
          {
            satisfacao: 4,
            dificuldade: 3,
            incomodo: false,
            ritmo_ok: true,
            texto: 'ok',
            enviado_em: 'e',
            dias: { numero: 2, semanas: { id: 's1', numero: 3 } },
          },
        ],
      });
      const [f] = await TestBed.inject(AcompanhamentoRepository).listarFeedbacksRecentes('a1');
      expect(f).toMatchObject({ semanaId: 's1', semanaNumero: 3, diaNumero: 2 });
      expect(f.feedback.texto).toBe('ok');
      expect(fake.ultima('feedback_sessao')?.metodos).toContainEqual([
        'eq',
        ['dias.semanas.aluno_id', 'a1'],
      ]);
      fake.responder('feedback_sessao', { error: { code: 'x' } });
      await expect(
        TestBed.inject(AcompanhamentoRepository).listarFeedbacksRecentes('a1'),
      ).rejects.toBeTruthy();
    });

    it('busca a semana completa (com vídeo) e as várias para exportar', async () => {
      const repo = TestBed.inject(AcompanhamentoRepository);
      const linha = {
        id: 's1',
        aluno_id: 'a1',
        numero: 3,
        rotulo_aba: 'Planilha 3',
        periodo: null,
        data_inicio: '2026-11-23',
        publicada_em: null,
        ciclos: { id: 'c1', nome: 'Base', objetivos: null },
        alunos: { nome: 'Aluno', ativo: true },
        dias: [{ ...linhaDia, id: 'd2', numero: 2 }, linhaDia],
      };
      fake.responder('semanas', { data: linha });
      const s = await repo.buscarSemana('s1');
      expect(s.dias.map((d) => d.numero)).toEqual([1, 2]);
      expect(s.dias[0].exercicios[0].prescricao).toMatchObject({
        nome: 'Agachamento',
        videoUrl: 'https://v',
      });
      expect(s).toMatchObject({ alunoNome: 'Aluno', alunoAtivo: true, ciclo: { id: 'c1' } });

      fake.responder('semanas', { data: null }, { error: { code: '42501' } });
      await expect(repo.buscarSemana('x')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
      await expect(repo.buscarSemana('x')).rejects.toMatchObject({ code: '42501' });

      expect(await repo.buscarSemanas([])).toEqual([]);
      fake.responder('semanas', { data: [{ ...linha, alunos: null, dias: null }] });
      const [v] = await repo.buscarSemanas(['s1']);
      expect(v).toMatchObject({ alunoNome: '', alunoAtivo: false, dias: [] });
      expect(fake.ultima('semanas')?.metodos).toContainEqual(['in', ['id', ['s1']]]);
      fake.responder('semanas', { error: { code: 'x' } });
      await expect(repo.buscarSemanas(['s1'])).rejects.toBeTruthy();
    });

    it('recomendações: do aluno, senão as gerais', async () => {
      const repo = TestBed.inject(AcompanhamentoRepository);
      fake.responder(
        'conteudo_referencia',
        {
          data: [
            { aluno_id: null, conteudo: 'Geral' },
            { aluno_id: 'a1', conteudo: ' Do aluno ' },
          ],
        },
        { data: [{ aluno_id: null, conteudo: 'Geral' }] },
        { data: [] },
      );
      expect(await repo.buscarRecomendacoes('a1')).toBe('Do aluno');
      expect(await repo.buscarRecomendacoes('a1')).toBe('Geral');
      expect(await repo.buscarRecomendacoes('a1')).toBeNull();
      fake.responder('conteudo_referencia', { error: { code: 'x' } });
      await expect(repo.buscarRecomendacoes('a1')).rejects.toBeTruthy();
    });

    it('comentário, ajuste e publicação', async () => {
      const repo = TestBed.inject(AcompanhamentoRepository);
      fake.responder('dias', { data: null });
      await repo.salvarComentario('d1', '  ');
      expect(fake.ultima('dias')?.metodos[0]).toEqual(['update', [{ comentario_treinador: null }]]);

      fake.responder('exercicios_prescritos', { data: null });
      await repo.ajustarExercicio('e1', { cargaKg: 105, cargaTexto: null });
      expect(fake.ultima('exercicios_prescritos')?.metodos[0]).toEqual([
        'update',
        [{ carga_kg: 105, carga_texto: null }],
      ]);

      fake.responder('semanas', { data: { publicada_em: '2026-12-04T10:00:00Z' } });
      expect(await repo.definirPublicacao('s1', true)).toBe('2026-12-04T10:00:00Z');
      fake.responder('semanas', { data: { publicada_em: null } });
      expect(await repo.definirPublicacao('s1', false)).toBeNull();
      expect(fake.ultima('semanas')?.metodos[0]).toEqual(['update', [{ publicada_em: null }]]);

      fake.responder('semanas', { error: { code: 'P0001', hint: 'ALUNO_INATIVO' } });
      await expect(repo.definirPublicacao('s1', true)).rejects.toMatchObject({
        code: 'CONFLITO',
        title: 'Aluno desativado',
      });
      fake.responder('semanas', { error: { code: '42501' } });
      await expect(repo.definirPublicacao('s1', true)).rejects.toMatchObject({ code: '42501' });
      fake.responder('dias', { error: { code: '42501' } });
      await expect(repo.salvarComentario('d1', 'x')).rejects.toBeTruthy();
      fake.responder('exercicios_prescritos', { error: { code: '42501' } });
      await expect(repo.ajustarExercicio('e1', {})).rejects.toBeTruthy();
    });

    it('adiciona no fim do dia e só remove exercício sem registro', async () => {
      const repo = TestBed.inject(AcompanhamentoRepository);
      const linha = {
        id: 'e9',
        posicao: 4,
        nome_original: 'Prancha',
        series_qtd: 3,
        series_texto: null,
        reps_min: null,
        reps_max: null,
        reps_texto: '30s',
        carga_kg: null,
        carga_texto: null,
        rpe_min: null,
        rpe_max: null,
        equipamento: null,
        intervalo_texto: null,
        video_url: null,
        nao_feito: false,
      };
      fake.responder('exercicios_prescritos', { data: { posicao: 3 } }, { data: linha });
      const novo = await repo.adicionarExercicio('d1', {
        nome: 'Prancha',
        seriesQtd: 3,
        repsTexto: '30s',
      });
      expect(novo.prescricao).toMatchObject({ id: 'e9', posicao: 4, nome: 'Prancha' });
      expect(novo.series).toEqual([]);
      expect(fake.ultima('exercicios_prescritos')?.metodos[0]).toEqual([
        'insert',
        [{ nome_original: 'Prancha', series_qtd: 3, reps_texto: '30s', dia_id: 'd1', posicao: 4 }],
      ]);
      fake.responder('exercicios_prescritos', { data: null }, { data: { ...linha, posicao: 1 } });
      expect((await repo.adicionarExercicio('d2', { nome: 'Prancha' })).prescricao.posicao).toBe(1);

      fake.responder('series_realizadas', { data: [{ id: 's1' }] });
      await expect(repo.removerExercicio('e1')).rejects.toMatchObject({
        code: 'CONFLITO',
        title: 'Exercício já registrado',
      });
      fake.responder('series_realizadas', { data: [] });
      fake.responder('exercicios_prescritos', { data: null });
      await repo.removerExercicio('e9');
      expect(fake.ultima('exercicios_prescritos')?.metodos).toEqual([
        ['delete', []],
        ['eq', ['id', 'e9']],
        ['eq', ['nao_feito', false]],
      ]);
      fake.responder('series_realizadas', { error: { code: '42501' } });
      await expect(repo.removerExercicio('e9')).rejects.toBeTruthy();
      fake.responder('exercicios_prescritos', { error: { code: '42501' } });
      await expect(repo.adicionarExercicio('d1', { nome: 'X' })).rejects.toBeTruthy();
    });

    it('ajuste só manda o que veio', () => {
      expect(paraAjusteLinha({ nome: 'X', rpeMin: 7, rpeMax: undefined })).toEqual({
        nome_original: 'X',
        rpe_min: 7,
      });
    });
  });
});

describe('repositórios do painel (demonstração)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideDadosTreinadorDemo()] });
    TestBed.inject(TreinadorMockDb).latenciaMs = 0;
  });

  it('indicadores seguem a regra da view', async () => {
    const lista = await TestBed.inject(AlunosRepository).listar();
    const por = (id: string) => lista.find((a) => a.id === id)!;
    expect(por('aluno-demo')).toMatchObject({
      semanasSemFeedback: 0,
      ultimaSemana: { id: 'semana-demo-3', numero: 3 },
    });
    expect(por('aluno-demo').ultimoIncomodo).not.toBeNull();
    expect(por('aluno-demo').ultimoTreino).not.toBeNull();
    expect(por('aluna-sem-feedback').semanasSemFeedback).toBe(3);
    expect(situacaoDo(por('aluno-novo'))).toBe('pendente');
    expect(situacaoDo(por('aluno-inativo'))).toBe('desativado');
    expect(lista.at(-1)?.id).toBe('aluno-inativo');
  });

  it('convida, recusa e-mail repetido, edita e desativa', async () => {
    const repo = TestBed.inject(AlunosRepository);
    const novo = await repo.convidar(dados);
    expect(novo).toMatchObject({ nome: 'Nova', email: 'nova@exemplo.test', vinculado: false });
    await expect(repo.convidar(dados)).rejects.toMatchObject({ code: 'CONFLITO' });

    const demo = await repo.alterar('aluno-demo', {
      nome: 'Aluno Demo',
      email: 'outro@exemplo.test',
      categoria: '93kg',
      pesoCorporal: null,
      observacoes: null,
    });
    expect(demo).toMatchObject({ categoria: '93kg', vinculado: false });

    const desativado = await repo.definirAtivo('aluno-demo', false);
    expect(desativado.desativadoEm).not.toBeNull();
    const semana = await TestBed.inject(AcompanhamentoRepository).buscarSemana('semana-demo-4');
    expect(semana.alunoAtivo).toBe(false);
    await expect(
      TestBed.inject(AcompanhamentoRepository).definirPublicacao('semana-demo-4', true),
    ).rejects.toMatchObject({ code: 'CONFLITO' });
    expect((await repo.definirAtivo('aluno-demo', true)).desativadoEm).toBeNull();
    await expect(repo.buscar('nada')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
  });

  it('acompanhamento: ciclos, marcas, feedbacks e edições na semana', async () => {
    const repo = TestBed.inject(AcompanhamentoRepository);
    const ciclos = await repo.listarCiclos('aluno-demo');
    expect(ciclos[0].semanas.map((s) => s.numero)).toEqual([4, 3, 2, 1]);
    expect((await repo.listarCiclos('aluna-sem-feedback'))[0].id).toBeNull();
    expect(await repo.listarMarcas('aluno-demo')).toHaveLength(3);
    expect(await repo.listarMarcas('aluno-novo')).toEqual([]);
    const feedbacks = await repo.listarFeedbacksRecentes('aluno-demo', 2);
    expect(feedbacks).toHaveLength(2);
    expect(feedbacks[0].semanaNumero).toBe(3);
    expect(await repo.buscarRecomendacoes('aluno-demo')).toContain('Respeite');

    await repo.salvarComentario('semana-demo-3-d1', ' Novo ');
    await repo.ajustarExercicio('semana-demo-3-agach', { cargaKg: 155 });
    const s = await repo.buscarSemana('semana-demo-3');
    expect(s.dias[0].comentarioTreinador).toBe('Novo');
    expect(s.dias[0].exercicios[0].prescricao.cargaKg).toBe(155);
    await expect(repo.ajustarExercicio('nada', {})).rejects.toMatchObject({
      code: 'NAO_ENCONTRADO',
    });
    await expect(repo.salvarComentario('nada', null)).rejects.toMatchObject({
      code: 'NAO_ENCONTRADO',
    });
    expect(await repo.definirPublicacao('semana-demo-4', true)).not.toBeNull();
    expect(await repo.definirPublicacao('semana-demo-4', false)).toBeNull();
    expect(
      (await repo.buscarSemanas(['semana-demo-2', 'semana-demo-1'])).map((x) => x.numero),
    ).toEqual([1, 2]);
    await expect(repo.buscarSemana('nada')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
  });

  it('acompanhamento: adiciona e remove exercício', async () => {
    const repo = TestBed.inject(AcompanhamentoRepository);
    const novo = await repo.adicionarExercicio('semana-demo-4-d1', {
      nome: 'Prancha',
      seriesQtd: 3,
    });
    expect(novo.prescricao).toMatchObject({ nome: 'Prancha', seriesQtd: 3, posicao: 4 });
    let dia = (await repo.buscarSemana('semana-demo-4')).dias[0];
    expect(dia.exercicios.at(-1)?.prescricao.id).toBe(novo.prescricao.id);
    await repo.removerExercicio(novo.prescricao.id);
    dia = (await repo.buscarSemana('semana-demo-4')).dias[0];
    expect(dia.exercicios.some((e) => e.prescricao.id === novo.prescricao.id)).toBe(false);
    await expect(repo.removerExercicio('semana-demo-3-agach')).rejects.toMatchObject({
      code: 'CONFLITO',
    });
    await expect(repo.removerExercicio('nada')).rejects.toMatchObject({ code: 'NAO_ENCONTRADO' });
  });

  it('semana importada aparece no acompanhamento', async () => {
    const { ImportacaoRepository } = await import('./importacao.repository');
    await TestBed.inject(ImportacaoRepository).aplicar(
      {
        alunoId: 'aluno-novo',
        arquivoNome: 'p.xlsx',
        bruto: null,
        dados: {
          ciclo: { id: null, objetivos: 'Objetivo' },
          recomendacoes: 'Nova recomendação',
          semanas: [
            {
              numero: 1,
              aba: 'Planilha 1',
              publicar: true,
              dias: [
                {
                  numero: 1,
                  descanso: false,
                  comentario: 'c',
                  feedback: { satisfacao: 5, texto: 'ok' },
                  exercicios: [
                    { posicao: 1, nome: 'Supino', series_qtd: 3, series: [{ numero: 1, reps: 5 }] },
                  ],
                },
                { numero: 7, descanso: true, feedback: null, exercicios: [] },
              ],
            },
          ],
        },
      },
      false,
    );
    const repo = TestBed.inject(AcompanhamentoRepository);
    const [ciclo] = await repo.listarCiclos('aluno-novo');
    expect(ciclo.objetivos).toBe('Objetivo');
    const semana = await repo.buscarSemana(ciclo.semanas[0].id);
    expect(semana.publicadaEm).not.toBeNull();
    expect(semana.dias[0].exercicios[0].series[0]).toMatchObject({ numero: 1, reps: 5 });
    expect(await repo.buscarRecomendacoes('aluno-demo')).toBe('Nova recomendação');
  });
});
