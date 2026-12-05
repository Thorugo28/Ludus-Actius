import {
  DIA_DESCANSO,
  abaCompeticaoFx,
  abaInformacoesFx,
  abaSemanalFx,
  exercicioFx,
  planilhaFx,
  semanaPadraoFx,
} from '@testing/factories/planilha-v2.factory';
import { ErroPlanilha } from '../planilha.types';
import { importarPlanilhaV2 } from './importador-v2';

function erroDe(fn: () => unknown): ErroPlanilha {
  try {
    fn();
  } catch (e) {
    if (e instanceof ErroPlanilha) return e;
    throw e;
  }
  throw new Error('não lançou ErroPlanilha');
}

describe('importador v2', () => {
  it('lê cabeçalho, dias por rótulo e as abas de referência', () => {
    const lida = importarPlanilhaV2(
      planilhaFx([
        abaSemanalFx('Planilha 1', semanaPadraoFx(), {
          categoria: '83kg',
          agachamento: '205x1',
          supino: '157,5x1',
          terra: 220,
          data: { data: '2026-11-23' },
          periodo: '23/11 a 29/11',
          objetivos: 'Total de 500 kg',
        }),
        abaInformacoesFx('1- Respeite o RPE.\r\n\r\n2- Durma bem.'),
        abaCompeticaoFx(),
      ]),
    );

    expect(lida.versaoTemplate).toBe('v2');
    expect(lida.semanas).toHaveLength(1);
    const [s] = lida.semanas;
    expect(s).toMatchObject({ aba: 'Planilha 1', numero: 1, temConteudo: true });
    expect(s.cabecalho).toEqual({
      nomeAluno: 'Aluno Demo',
      categoria: '83kg',
      e1rm: {
        agachamento: { cargaKg: 205, reps: 1, texto: '205x1' },
        supino: { cargaKg: 157.5, reps: 1, texto: '157,5x1' },
        terra: { cargaKg: 220, reps: 1, texto: '220' },
      },
      data: '2026-11-23',
      periodo: '23/11 a 29/11',
      objetivosCiclo: 'Total de 500 kg',
    });
    expect(s.dias.map((d) => [d.numero, d.rotulo, d.descanso, d.exercicios.length])).toEqual([
      [1, 'Segunda', false, 1],
      [2, 'Terça', false, 1],
      [3, 'Quarta', false, 1],
      [4, 'Quinta', false, 1],
      [5, 'Sexta', false, 1],
      [6, 'Sábado', false, 1],
      [7, 'Domingo', true, 0],
    ]);
    expect(s.dias[0].feedback).toEqual({
      satisfacao: 4,
      dificuldade: 3,
      incomodo: false,
      ritmoOk: true,
      texto: '',
    });
    expect(s.dias[5].exercicios[0]).toMatchObject({
      nome: 'Cardio',
      seriesQtd: null,
      cargaKg: null,
    });
    expect(lida.recomendacoes).toBe('1- Respeite o RPE.\n\n2- Durma bem.');
    expect(lida.abasIgnoradas).toEqual(['Planos de Competição']);
    expect(lida.avisos).toEqual([]);
  });

  it('dias com número diferente de exercícios, séries feitas e RPE que virou data', () => {
    const dias = semanaPadraoFx();
    dias[0] = {
      comentario: 'Desce controlado',
      feedbackTexto: 'Boa sessão',
      satisfacao: 5,
      exercicios: [
        exercicioFx({
          nome: 'Trenó',
          series: '3 idas e 2 voltas',
          reps: undefined,
          peso: '50/50/75',
          rpe: undefined,
        }),
        exercicioFx({
          nome: 'Agachamento ',
          series: 2,
          reps: 7,
          peso: 140,
          rpe: { data: '2026-07-06' },
          feitas: [
            [140, 7],
            ['142,5', '6'],
          ],
        }),
        exercicioFx({
          nome: 'Flexão Nórdica',
          series: '4x8',
          reps: undefined,
          peso: 'PC',
          feitas: [['PC', 8]],
        }),
        exercicioFx({
          nome: 'Desenvolvimento com ktb',
          peso: 'ktb amarelo',
          feitas: [
            [undefined, 10],
            ['VG', 'x'],
          ],
        }),
        exercicioFx({
          nome: 'Remada',
          reps: '6 a 10',
          equipamento: 'Cinto',
          video: 'https://exemplo.test/v',
          intervalo: '2 min',
        }),
      ],
      linhasVazias: 2,
    };
    const lida = importarPlanilhaV2(planilhaFx([abaSemanalFx('Planilha Semana 0', dias)]));
    const [dia1] = lida.semanas[0].dias;

    expect(lida.semanas[0].numero).toBe(0);
    expect(dia1.comentarioTreinador).toBe('Desce controlado');
    expect(dia1.feedback).toMatchObject({ satisfacao: 5, dificuldade: null, texto: 'Boa sessão' });
    expect(dia1.exercicios.map((e) => e.posicao)).toEqual([1, 2, 3, 4, 5]);
    expect(dia1.exercicios[0]).toMatchObject({
      seriesQtd: null,
      seriesTexto: '3 idas e 2 voltas',
      cargaTexto: '50/50/75',
      series: [],
    });
    expect(dia1.exercicios[1]).toMatchObject({
      nome: 'Agachamento',
      rpeMin: 6,
      rpeMax: 7,
      series: [
        { numero: 1, cargaKg: 140, cargaTexto: null, reps: 7 },
        { numero: 2, cargaKg: 142.5, cargaTexto: null, reps: 6 },
      ],
    });
    expect(dia1.exercicios[2]).toMatchObject({
      seriesQtd: 4,
      repsMin: 8,
      repsMax: 8,
      cargaKg: null,
      cargaTexto: 'PC',
    });
    expect(dia1.exercicios[3].series).toEqual([
      { numero: 1, cargaKg: null, cargaTexto: null, reps: 10 },
      { numero: 2, cargaKg: null, cargaTexto: 'VG', reps: null },
    ]);
    expect(dia1.exercicios[4]).toMatchObject({
      repsMin: 6,
      repsMax: 10,
      repsTexto: '6 a 10',
      equipamento: 'Cinto',
      videoUrl: 'https://exemplo.test/v',
      intervaloTexto: '2 min',
    });
    expect(lida.avisos.map((a) => [a.celula, a.nivel])).toEqual([
      ['Q19', 'info'],
      ['I21', 'info'],
    ]);
    expect(lida.avisos[0].mensagem).toContain('lido como 6-7');
  });

  it('aba em branco: dias sem exercício viram descanso e a semana fica sem conteúdo', () => {
    const vazia = Array.from({ length: 7 }, () => ({ exercicios: [], linhasVazias: 4 }));
    const lida = importarPlanilhaV2(planilhaFx([abaSemanalFx('Planilha Semanal', vazia)]));
    expect(lida.semanas[0]).toMatchObject({ numero: 1, temConteudo: false });
    expect(lida.semanas[0].dias.every((d) => d.descanso && d.feedback === null)).toBe(true);
    expect(lida.avisos[0].mensagem).toContain('usei a posição');
  });

  it('ordena as semanas pelo número e aceita várias abas', () => {
    const lida = importarPlanilhaV2(
      planilhaFx([
        abaSemanalFx('Planilha 2', semanaPadraoFx()),
        abaSemanalFx('Planilha 1', semanaPadraoFx()),
      ]),
    );
    expect(lida.semanas.map((s) => s.numero)).toEqual([1, 2]);
  });

  it('DESCANSO no meio de exercícios é ignorado, com aviso', () => {
    const dias = [
      { exercicios: [exercicioFx(), { nome: 'DESCANSO' }, exercicioFx({ nome: 'Supino' })] },
      DIA_DESCANSO,
    ];
    const lida = importarPlanilhaV2(planilhaFx([abaSemanalFx('Planilha 1', dias)]));
    expect(lida.semanas[0].dias[0].exercicios.map((e) => [e.posicao, e.nome])).toEqual([
      [1, 'Agachamento'],
      [2, 'Supino'],
    ]);
    expect(lida.avisos[0].mensagem).toContain('DESCANSO');
  });

  it('linha sem nome com valores é ignorada, com aviso', () => {
    const aba = abaSemanalFx('Planilha 1', [
      { exercicios: [exercicioFx(), exercicioFx({ nome: undefined })] },
    ]);
    const lida = importarPlanilhaV2(planilhaFx([aba]));
    expect(lida.semanas[0].dias[0].exercicios).toHaveLength(1);
    expect(lida.avisos[0]).toMatchObject({ celula: 'B19', nivel: 'aviso' });
  });

  it('sem a linha de feedback: lê até o próximo dia e avisa', () => {
    const dias = [
      { exercicios: [exercicioFx()], semLinhaDeFeedback: true },
      { exercicios: [exercicioFx()] },
    ];
    const lida = importarPlanilhaV2(planilhaFx([abaSemanalFx('Planilha 1', dias)]));
    expect(lida.semanas[0].dias[0]).toMatchObject({ feedback: null });
    expect(lida.semanas[0].dias[0].exercicios).toHaveLength(1);
    expect(lida.avisos[0].mensagem).toContain('Satisfação geral');
  });

  it('E1RM em formato estranho gera aviso', () => {
    const lida = importarPlanilhaV2(
      planilhaFx([abaSemanalFx('Planilha 1', semanaPadraoFx(), { agachamento: 'alto' })]),
    );
    expect(lida.semanas[0].cabecalho.e1rm).toEqual({});
    expect(lida.avisos[0]).toMatchObject({ celula: 'E9' });
  });

  it('sem Informações Relevantes, recomendações nulas', () => {
    const lida = importarPlanilhaV2(
      planilhaFx([abaSemanalFx('Planilha 1', semanaPadraoFx()), abaInformacoesFx()]),
    );
    expect(lida.recomendacoes).toBeNull();
  });

  describe('assinatura', () => {
    it('título diferente aponta C2', () => {
      const erro = erroDe(() =>
        importarPlanilhaV2(
          planilhaFx([abaSemanalFx('Planilha 1', semanaPadraoFx(), { titulo: 'Outra planilha' })]),
        ),
      );
      expect(erro).toMatchObject({ aba: 'Planilha 1', celula: 'C2' });
      expect(erro.detalhe).toContain('aba "Planilha 1", célula C2');
    });

    it('sem abas semanais', () => {
      const erro = erroDe(() => importarPlanilhaV2(planilhaFx([abaInformacoesFx()])));
      expect(erro.detalhe).toContain('nenhuma aba semanal');
    });

    it('sem nenhum dia', () => {
      const erro = erroDe(() => importarPlanilhaV2(planilhaFx([abaSemanalFx('Planilha 1', [])])));
      expect(erro).toMatchObject({ celula: 'B15' });
    });

    it('cabeçalho do dia sem "Exercícios"', () => {
      const aba = abaSemanalFx('Planilha 1', semanaPadraoFx(), {}, { B16: 'Exercício x' });
      expect(erroDe(() => importarPlanilhaV2(planilhaFx([aba])))).toMatchObject({ celula: 'B16' });
    });

    it('cabeçalho do dia sem a coluna RPE', () => {
      const aba = abaSemanalFx('Planilha 1', semanaPadraoFx(), {}, { Q16: null });
      const erro = erroDe(() => importarPlanilhaV2(planilhaFx([aba])));
      expect(erro.message).toContain('"RPE"');
      expect(erro.celula).toBe('B16');
    });

    it('cabeçalho do dia sem as colunas de série', () => {
      const sem = Object.fromEntries(['F16', 'H16', 'J16', 'L16', 'N16'].map((c) => [c, null]));
      const aba = abaSemanalFx('Planilha 1', semanaPadraoFx(), {}, sem);
      expect(erroDe(() => importarPlanilhaV2(planilhaFx([aba]))).message).toContain('Série 1');
    });

    it('duas abas com o mesmo número de semana', () => {
      const erro = erroDe(() =>
        importarPlanilhaV2(
          planilhaFx([
            abaSemanalFx('Planilha 1', semanaPadraoFx()),
            abaSemanalFx('Cópia de Planilha 1', semanaPadraoFx()),
          ]),
        ),
      );
      expect(erro.message).toContain('mesmo número de semana (1)');
      expect(erro.detalhe).toBe(erro.message);
    });
  });

  it('coluna de série extra (Série 6) também é lida', () => {
    const aba = abaSemanalFx(
      'Planilha 1',
      [{ exercicios: [exercicioFx({ feitas: [[100, 5]] })] }],
      {},
      { T16: 'Série 6', T18: 100, U18: 4 },
    );
    const lida = importarPlanilhaV2(planilhaFx([aba]));
    expect(lida.semanas[0].dias[0].exercicios[0].series.map((s) => s.numero)).toEqual([1, 6]);
  });
});
