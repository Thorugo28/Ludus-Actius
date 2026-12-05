import { AbaBruta, PlanilhaBruta, ValorCelula } from '@features/planilha/planilha.types';

/**
 * Monta abas no layout da "Planilha de treinamento v2" para testar o importador,
 * igual ao arquivo real (cabeçalho nas linhas 2 a 13, blocos de dia a partir da 15),
 * mas só com dados falsos. Endereços: ver docs/especificacao-planilha-v2-modelo-de-dados.md.
 */

export interface ExercicioFx {
  readonly nome?: ValorCelula;
  readonly series?: ValorCelula;
  readonly reps?: ValorCelula;
  readonly peso?: ValorCelula;
  readonly rpe?: ValorCelula;
  readonly equipamento?: ValorCelula;
  readonly video?: ValorCelula;
  readonly intervalo?: ValorCelula;
  /** Séries feitas: [peso, reps] por série (até 5). */
  readonly feitas?: readonly (readonly [ValorCelula | undefined, ValorCelula | undefined])[];
}

export interface DiaFx {
  readonly exercicios: readonly ExercicioFx[];
  readonly comentario?: string;
  readonly feedbackTexto?: string;
  readonly satisfacao?: ValorCelula;
  readonly dificuldade?: ValorCelula;
  readonly incomodo?: ValorCelula;
  readonly ritmo?: ValorCelula;
  /** Linhas em branco depois dos exercícios (a planilha em branco tem 4 por dia). */
  readonly linhasVazias?: number;
  /** Tira a linha "Satisfação geral…" (para testar o aviso). */
  readonly semLinhaDeFeedback?: boolean;
}

export interface CabecalhoFx {
  readonly titulo?: ValorCelula;
  readonly nome?: ValorCelula;
  readonly categoria?: ValorCelula;
  readonly agachamento?: ValorCelula;
  readonly supino?: ValorCelula;
  readonly terra?: ValorCelula;
  readonly data?: ValorCelula;
  readonly periodo?: ValorCelula;
  readonly objetivos?: ValorCelula;
}

const NOMES_DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const COLUNAS_SERIE = ['F', 'H', 'J', 'L', 'N'];
const COLUNAS_REPS = ['G', 'I', 'K', 'M', 'O'];

export const DIA_DESCANSO: DiaFx = {
  exercicios: [{ nome: 'DESCANSO' }, { nome: 'DESCANSO' }],
};

export function exercicioFx(p: ExercicioFx = {}): ExercicioFx {
  return { nome: 'Agachamento', series: 3, reps: 5, peso: 100, rpe: 7, ...p };
}

export function abaSemanalFx(
  nome: string,
  dias: readonly DiaFx[],
  cabecalho: CabecalhoFx = {},
  ajustes: Readonly<Record<string, ValorCelula | null>> = {},
): AbaBruta {
  const c: Record<string, ValorCelula> = {};
  const por = (end: string, v: ValorCelula | undefined) => {
    if (v !== undefined && v !== '') c[end] = v;
  };

  por('C2', cabecalho.titulo ?? 'Ludus Actius - Preparação física');
  por('J2', 'Objetivos do ciclo:');
  por('U2', 'Escala de RPE');
  por('C3', 'Treinador:');
  por('E3', 'Treinador Fictício');
  por('C6', 'Informações do aluno:');
  por('C7', 'Nome:');
  por('E7', cabecalho.nome ?? 'Aluno Demo');
  por('C8', 'Categoria:');
  por('E8', cabecalho.categoria);
  por('C9', 'E1RM Agachamento:');
  por('E9', cabecalho.agachamento);
  por('C10', 'E1RM Supino:');
  por('E10', cabecalho.supino);
  por('C11', 'E1RM L. Terra:');
  por('E11', cabecalho.terra);
  por('C12', 'Data:');
  por('E12', cabecalho.data);
  por('C13', 'Período:');
  por('E13', cabecalho.periodo);
  por('J3', cabecalho.objetivos);

  let L = 15;
  dias.forEach((dia, i) => {
    por(`B${L}`, NOMES_DIAS[i]);
    por(`U${L}`, 'Comentários');
    por(`Z${L}`, 'Feedback do aluno');
    const h = L + 1;
    por(`B${h}`, 'Exercícios');
    por(`C${h}`, 'Séries');
    por(`D${h}`, 'Repetições');
    por(`E${h}`, 'Peso');
    COLUNAS_SERIE.forEach((col, s) => por(`${col}${h}`, `Série ${s + 1}`));
    por(`P${h}`, 'Equipamento');
    por(`Q${h}`, 'RPE');
    por(`R${h}`, 'Vídeo');
    por(`S${h}`, 'Tempo de\nIntervalo');
    por(`U${h}`, dia.comentario);
    por(`Z${h}`, dia.feedbackTexto);
    COLUNAS_SERIE.forEach((col, s) => {
      por(`${col}${h + 1}`, 'Peso');
      por(`${COLUNAS_REPS[s]}${h + 1}`, 'nº Reps');
    });

    let linha = h + 2;
    for (const e of dia.exercicios) {
      por(`B${linha}`, e.nome);
      por(`C${linha}`, e.series);
      por(`D${linha}`, e.reps);
      por(`E${linha}`, e.peso);
      por(`P${linha}`, e.equipamento);
      por(`Q${linha}`, e.rpe);
      por(`R${linha}`, e.video);
      por(`S${linha}`, e.intervalo);
      (e.feitas ?? []).forEach(([peso, reps], s) => {
        por(`${COLUNAS_SERIE[s]}${linha}`, peso);
        por(`${COLUNAS_REPS[s]}${linha}`, reps);
      });
      linha++;
    }
    linha += dia.linhasVazias ?? 0;

    if (!dia.semLinhaDeFeedback) {
      por(`B${linha}`, 'Satisfação geral com seu desempenho na sessão: ->');
      por(`C${linha}`, dia.satisfacao);
      por(`D${linha}`, 'Grau de dificuldade geral da sessão: ->');
      por(`F${linha}`, dia.dificuldade);
      por(
        `H${linha}`,
        'Sentiu algum incômodo articular ou mal-estar durante a sessão?\nSe sim, descreva ',
      );
      por(`N${linha}`, dia.incomodo);
      por(`P${linha}`, 'A dinâmica e o ritmo da sessão se encaixam na sua rotina? ->');
      por(`S${linha}`, dia.ritmo);
    }
    L = linha + 2;
  });

  for (const [end, v] of Object.entries(ajustes)) {
    if (v === null) delete c[end];
    else c[end] = v;
  }
  return { nome, celulas: c };
}

export function abaInformacoesFx(recomendacoes?: string): AbaBruta {
  const c: Record<string, ValorCelula> = {
    E2: 'Ludus Actius - Powerlifting',
    B17: 'Recomendações',
  };
  if (recomendacoes) c['B18'] = recomendacoes;
  return { nome: 'Informaçoes Relevantes', celulas: c };
}

export function abaCompeticaoFx(): AbaBruta {
  return { nome: 'Planos de Competição', celulas: { C2: 'Ludus Actius - Powerlifting' } };
}

/** Semana típica: 7 dias, Domingo de descanso. */
export function semanaPadraoFx(): DiaFx[] {
  return [
    { exercicios: [exercicioFx()], satisfacao: 4, dificuldade: 3, incomodo: 'Não', ritmo: 'Sim' },
    { exercicios: [exercicioFx({ nome: 'Supino' })] },
    { exercicios: [exercicioFx({ nome: 'Levantamento Terra' })] },
    { exercicios: [exercicioFx({ nome: 'Supino inclinado' })] },
    { exercicios: [exercicioFx({ nome: 'Remada' })] },
    {
      exercicios: [
        exercicioFx({
          nome: 'Cardio',
          series: undefined,
          reps: undefined,
          peso: undefined,
          rpe: undefined,
        }),
      ],
    },
    DIA_DESCANSO,
  ];
}

export function planilhaFx(
  abas: readonly AbaBruta[],
  arquivo = 'planilha-teste.xlsx',
): PlanilhaBruta {
  return { arquivo, abas };
}
