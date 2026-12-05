import { AlunoPainel, SemanaDetalhe } from './painel.types';
import { montarPlanilhaExportacao } from './exportacao.mapper';

const aluno = { nome: 'Aluno Demo', categoria: '83kg' } as AlunoPainel;

function semana(numero: number, objetivos: string | null): SemanaDetalhe {
  return {
    id: `s${numero}`,
    alunoId: 'a',
    alunoNome: 'Aluno Demo',
    alunoAtivo: true,
    numero,
    rotuloAba: null,
    periodo: null,
    dataInicio: null,
    publicadaEm: null,
    ciclo: { id: 'c', nome: null, objetivos },
    dias: [
      {
        id: 'd',
        semanaId: `s${numero}`,
        numero: 1,
        descanso: false,
        comentarioTreinador: 'c',
        feedback: {
          satisfacao: 4,
          dificuldade: 3,
          incomodo: true,
          ritmoOk: null,
          texto: 't',
          enviadoEm: 'e',
        },
        exercicios: [
          {
            prescricao: {
              id: 'e',
              posicao: 1,
              nome: 'Supino',
              seriesQtd: 3,
              seriesTexto: null,
              repsMin: 5,
              repsMax: 5,
              repsTexto: null,
              cargaKg: 100,
              cargaTexto: null,
              rpeMin: null,
              rpeMax: null,
              equipamento: null,
              intervaloTexto: null,
            },
            series: [{ numero: 1, cargaKg: 100, cargaTexto: null, reps: 5, feita: true }],
            naoFeito: false,
          },
        ],
      },
    ],
  };
}

describe('montarPlanilhaExportacao', () => {
  it('junta aluno, marcas, semanas e recomendações', () => {
    const p = montarPlanilhaExportacao({
      treinador: 'Treinador',
      aluno,
      marcas: [{ levantamento: 'supino', cargaKg: 120, reps: 1, e1rmKg: 120, data: 'd' }],
      semanas: [semana(1, 'Antigo'), semana(2, null)],
      recomendacoes: 'R',
    });
    expect(p).toMatchObject({
      treinador: 'Treinador',
      aluno: { nome: 'Aluno Demo', categoria: '83kg' },
      e1rm: { supino: { cargaKg: 120, reps: 1 } },
      objetivosCiclo: 'Antigo',
      recomendacoes: 'R',
    });
    const dia = p.semanas[1].dias[0];
    expect(dia.feedback).toEqual({
      satisfacao: 4,
      dificuldade: 3,
      incomodo: true,
      ritmoOk: null,
      texto: 't',
    });
    expect(dia.exercicios[0]).toMatchObject({ nome: 'Supino', videoUrl: null });
    expect(dia.exercicios[0].series).toEqual([
      { numero: 1, cargaKg: 100, cargaTexto: null, reps: 5 },
    ]);
  });

  it('sem objetivos em nenhuma semana', () => {
    expect(
      montarPlanilhaExportacao({
        treinador: null,
        aluno,
        marcas: [],
        semanas: [{ ...semana(1, null), ciclo: null }],
        recomendacoes: null,
      }).objetivosCiclo,
    ).toBeNull();
  });
});
