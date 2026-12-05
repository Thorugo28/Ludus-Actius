import { importarPlanilhaV2 } from '@features/planilha/v2/importador-v2';
import {
  abaInformacoesFx,
  abaSemanalFx,
  exercicioFx,
  planilhaFx,
  semanaPadraoFx,
} from '@testing/factories/planilha-v2.factory';
import { montarBruto, montarDados, paraRelatorio, semanasEscolhidas } from './importacao.mapper';
import { EscolhasImportacao } from './importacao.types';

const lida = importarPlanilhaV2(
  planilhaFx([
    abaSemanalFx('Planilha 1', semanaPadraoFx(), {
      categoria: '74kg',
      agachamento: '180x2',
      objetivos: 'Antigo',
    }),
    abaSemanalFx(
      'Planilha 2',
      [
        {
          exercicios: [exercicioFx({ feitas: [['PC', 8]], intervalo: '2 min' })],
          comentario: 'Foco',
          satisfacao: 4,
          incomodo: 'Sim',
          feedbackTexto: 'Ok',
        },
      ],
      { categoria: '83kg', objetivos: 'Novo objetivo', data: '30/11/2026' },
    ),
    abaInformacoesFx('1- Respeite o RPE.'),
  ]),
);

const escolhas: EscolhasImportacao = {
  cicloId: 'c1',
  semanas: { 1: { importar: true, publicar: true }, 2: { importar: true, publicar: false } },
  atualizarRecomendacoes: true,
};

describe('importacao.mapper', () => {
  it('semanasEscolhidas respeita a marcação', () => {
    expect(
      semanasEscolhidas(lida, {
        ...escolhas,
        semanas: { 2: { importar: true, publicar: true } },
      }).map((s) => s.numero),
    ).toEqual([2]);
  });

  it('montarDados gera o jsonb da RPC em snake_case', () => {
    const dados = montarDados(lida, escolhas) as Record<string, unknown>;
    expect(dados['ciclo']).toEqual({ id: 'c1', objetivos: 'Novo objetivo' });
    expect(dados['categoria']).toBe('83kg');
    expect(dados['recomendacoes']).toBe('1- Respeite o RPE.');
    const semanas = dados['semanas'] as Record<string, unknown>[];
    expect(semanas.map((s) => [s['numero'], s['publicar'], s['data_inicio']])).toEqual([
      [1, true, null],
      [2, false, '2026-11-30'],
    ]);
    expect(semanas[0]['e1rm']).toEqual([{ levantamento: 'agachamento', carga_kg: 180, reps: 2 }]);
    const dia = (semanas[1]['dias'] as Record<string, unknown>[])[0];
    expect(dia).toMatchObject({
      numero: 1,
      descanso: false,
      comentario: 'Foco',
      feedback: { satisfacao: 4, dificuldade: null, incomodo: true, ritmo_ok: null, texto: 'Ok' },
    });
    expect((dia['exercicios'] as unknown[])[0]).toEqual({
      posicao: 1,
      nome: 'Agachamento',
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
      video_url: null,
      intervalo_texto: '2 min',
      series: [{ numero: 1, carga_kg: null, carga_texto: 'PC', reps: 8 }],
    });
  });

  it('sem recomendações marcadas e ciclo novo', () => {
    const dados = montarDados(lida, {
      ...escolhas,
      cicloId: null,
      atualizarRecomendacoes: false,
    }) as Record<string, unknown>;
    expect(dados['recomendacoes']).toBeNull();
    expect((dados['ciclo'] as Record<string, unknown>)['id']).toBeNull();
  });

  it('montarBruto devolve a planilha lida', () => {
    const bruta = planilhaFx([]);
    expect(montarBruto(bruta)).toBe(bruta);
  });

  it('paraRelatorio converte o jsonb da RPC', () => {
    const r = paraRelatorio({
      simulacao: true,
      ciclo_criado: false,
      semanas: [
        {
          numero: 1,
          aba: 'Planilha 1',
          semana_id: 's1',
          acao: 'atualizada',
          publicada: true,
          publicada_agora: false,
          exercicios_criados: 1,
          exercicios_alterados: 2,
          exercicios_iguais: 3,
          exercicios_removidos: 4,
          series_importadas: 5,
          series_atualizadas: 6,
          series_mantidas_portal: 7,
          feedbacks_importados: 8,
          feedbacks_mantidos_portal: 9,
        },
        { numero: 2, acao: 'criada' },
      ],
      conflitos: [
        {
          semana: 1,
          dia: 2,
          posicao: 3,
          tipo: 'sumiu',
          nome_portal: 'Supino',
          nome_planilha: null,
          series_registradas: 2,
        },
        {
          semana: 1,
          dia: 2,
          posicao: 1,
          tipo: 'trocou_exercicio',
          nome_portal: 'A',
          nome_planilha: 'B',
          series_registradas: 1,
        },
      ],
      divergencias: [
        {
          semana: 1,
          dia: 1,
          posicao: 1,
          exercicio: 'Agachamento',
          serie: 1,
          portal: '155 × 5',
          planilha: '150 × 5',
        },
      ],
      avisos: ['Aviso'],
      recomendacoes_atualizadas: true,
      precisa_confirmar: true,
    });
    expect(r.simulacao).toBe(true);
    expect(r.semanas[0]).toMatchObject({
      acao: 'atualizada',
      publicada: true,
      exerciciosRemovidos: 4,
      feedbacksMantidosPortal: 9,
    });
    expect(r.semanas[1]).toMatchObject({ acao: 'criada', aba: '', exerciciosCriados: 0 });
    expect(r.conflitos.map((c) => [c.tipo, c.nomePlanilha])).toEqual([
      ['sumiu', null],
      ['trocou_exercicio', 'B'],
    ]);
    expect(r.divergencias[0].portal).toBe('155 × 5');
    expect(r).toMatchObject({
      avisos: ['Aviso'],
      recomendacoesAtualizadas: true,
      precisaConfirmar: true,
    });
  });

  it('paraRelatorio tolera resposta vazia', () => {
    expect(paraRelatorio(null)).toEqual({
      simulacao: false,
      cicloCriado: false,
      semanas: [],
      conflitos: [],
      divergencias: [],
      avisos: [],
      recomendacoesAtualizadas: false,
      precisaConfirmar: false,
    });
  });
});
