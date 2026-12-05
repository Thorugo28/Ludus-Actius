import { CatalogoRepository } from '../catalogo.repository';
import { CatalogoMockRepository } from './catalogo-mock';
import { Injectable, Provider, inject } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import {
  DiaDeTreino,
  ExercicioDoDia,
  ExercicioPrescrito,
  FeedbackSessao,
  SerieRealizada,
} from '@shared/types/treino';
import {
  ALUNO_INATIVO,
  EXERCICIO_COM_REGISTRO,
  AcompanhamentoRepository,
  NAO_ENCONTRADA_SEMANA,
} from '../acompanhamento.repository';
import { AlunosRepository, EMAIL_REPETIDO } from '../alunos.repository';
import { ImportacaoRepository, NAO_ENCONTRADO_ALUNO } from '../importacao.repository';
import {
  AlunoResumo,
  CicloResumo,
  PedidoImportacao,
  RelatorioImportacao,
  RelatorioSemana,
} from '../importacao.types';
import {
  AjustePrescricao,
  AlunoPainel,
  CicloComSemanas,
  DadosAluno,
  DadosTreinador,
  FeedbackRecente,
  MarcaAtual,
  SemanaDetalhe,
  SemanaResumo,
  Treinador,
} from '../painel.types';
import {
  TreinadoresRepository,
  PROPRIO_ACESSO,
  TREINADOR_COM_ALUNOS,
} from '../treinadores.repository';

/**
 * Repositórios do painel no modo demonstração (`npm run start:demo`, E2E, testes de tela):
 * dados falsos em memória, com datas relativas a hoje. As regras finas (RLS, conflitos de
 * reimportação, séries do portal) são do banco e são testadas em supabase/tests.
 */

const DIA_MS = 24 * 60 * 60 * 1000;
const diasAtras = (n: number) => new Date(Date.now() - n * DIA_MS).toISOString();

interface AlunoMock {
  id: string;
  nome: string;
  email: string;
  categoria: string | null;
  pesoCorporal: number | null;
  observacoes: string | null;
  ativo: boolean;
  vinculado: boolean;
  desativadoEm: string | null;
  criadoEm: string;
  treinadorId: string;
}

/** Treinadores da demonstração: o logado (PERFIS_MOCK.treinador, mestre) e um treinador comum. */
export const TREINADOR_DEMO_ID = 'mock-treinador';
export const OUTRO_TREINADOR_ID = 'mock-treinador-2';

const TREINADORES_SEED: readonly Treinador[] = [
  {
    email: 'treinador@exemplo.test',
    nome: 'Treinador Demo',
    admin: true,
    perfilId: TREINADOR_DEMO_ID,
    alunos: 0,
  },
  {
    email: 'outro.treinador@exemplo.test',
    nome: 'Outro Treinador',
    admin: false,
    perfilId: OUTRO_TREINADOR_ID,
    alunos: 0,
  },
];

const ALUNOS_SEED: readonly AlunoMock[] = [
  {
    id: 'aluno-demo',
    nome: 'Aluno Demo',
    email: 'aluno@exemplo.test',
    categoria: '83kg',
    pesoCorporal: 82.4,
    observacoes: 'Compete em março. Joelho esquerdo sensível no agachamento profundo.',
    ativo: true,
    vinculado: true,
    desativadoEm: null,
    criadoEm: diasAtras(60),
    treinadorId: TREINADOR_DEMO_ID,
  },
  {
    id: 'aluna-sem-feedback',
    nome: 'Bruna Exemplo',
    email: 'bruna@exemplo.test',
    categoria: '63kg',
    pesoCorporal: null,
    observacoes: null,
    ativo: true,
    vinculado: true,
    desativadoEm: null,
    criadoEm: diasAtras(40),
    treinadorId: OUTRO_TREINADOR_ID,
  },
  {
    id: 'aluno-novo',
    nome: 'Aluna Nova',
    email: 'aluna.nova@exemplo.test',
    categoria: null,
    pesoCorporal: null,
    observacoes: null,
    ativo: true,
    vinculado: false,
    desativadoEm: null,
    criadoEm: diasAtras(1),
    treinadorId: TREINADOR_DEMO_ID,
  },
  {
    id: 'aluno-inativo',
    nome: 'Aluno Inativo',
    email: 'inativo@exemplo.test',
    categoria: '74kg',
    pesoCorporal: null,
    observacoes: null,
    ativo: false,
    vinculado: true,
    desativadoEm: diasAtras(20),
    criadoEm: diasAtras(120),
    treinadorId: TREINADOR_DEMO_ID,
  },
];

/** Alunos iniciais da demonstração (cópia; o banco em memória muda com o uso). */
export const ALUNOS_DEMO: readonly AlunoResumo[] = ALUNOS_SEED.map((a) => ({
  id: a.id,
  nome: a.nome,
  email: a.email,
  categoria: a.categoria,
  ativo: a.ativo,
}));

// ---------------------------------------------------------------------------
// Semanas de exemplo
// ---------------------------------------------------------------------------

type Prescricao = Partial<Omit<ExercicioPrescrito, 'id' | 'posicao' | 'nome'>>;
type SerieSeed = readonly [number | string, number];

function exercicio(
  id: string,
  posicao: number,
  nome: string,
  p: Prescricao,
  feitas: readonly SerieSeed[] = [],
): ExercicioDoDia {
  const series: SerieRealizada[] = feitas.map(([carga, reps], i) => ({
    numero: i + 1,
    cargaKg: typeof carga === 'number' ? carga : null,
    cargaTexto: typeof carga === 'string' ? carga : null,
    reps,
    feita: true,
  }));
  return {
    prescricao: {
      id,
      posicao,
      nome,
      seriesQtd: null,
      seriesTexto: null,
      repsMin: null,
      repsMax: null,
      repsTexto: null,
      cargaKg: null,
      cargaTexto: null,
      rpeMin: null,
      rpeMax: null,
      equipamento: null,
      intervaloTexto: null,
      videoUrl: null,
      ...p,
    },
    series,
    naoFeito: false,
  };
}

function feedback(
  satisfacao: number,
  dificuldade: number,
  incomodo: boolean,
  texto: string,
  enviadoEm: string,
): FeedbackSessao {
  return { satisfacao, dificuldade, incomodo, ritmoOk: true, texto, enviadoEm };
}

function dia(
  semanaId: string,
  numero: number,
  exercicios: readonly ExercicioDoDia[],
  extra: { comentario?: string; feedback?: FeedbackSessao; descanso?: boolean } = {},
): DiaDeTreino {
  return {
    id: `${semanaId}-d${numero}`,
    semanaId,
    numero,
    descanso: extra.descanso ?? exercicios.length === 0,
    comentarioTreinador: extra.comentario ?? null,
    exercicios,
    feedback: extra.feedback ?? null,
  };
}

/** Semana base de força (prescrição do Aluno Demo), com registros conforme `feito`. */
function semanaDemo(
  id: string,
  numero: number,
  publicadaHa: number | null,
  feito: 'tudo' | 'parcial' | 'nada',
  cargaAgach: number,
): SemanaMock {
  const e = (p: string) => `${id}-${p}`;
  const tudo = feito === 'tudo';
  const algo = feito !== 'nada';
  const quando = publicadaHa === null ? null : diasAtras(Math.max(publicadaHa - 1, 0));
  const dias = [
    dia(
      id,
      1,
      [
        exercicio(
          e('agach'),
          1,
          'Agachamento',
          {
            seriesQtd: 5,
            repsMin: 3,
            repsMax: 3,
            cargaKg: cargaAgach,
            rpeMin: 7,
            rpeMax: 7,
            equipamento: 'Cinto',
            intervaloTexto: '3 min',
          },
          algo ? Array.from({ length: 5 }, () => [cargaAgach, 3] as const) : [],
        ),
        exercicio(
          e('supino'),
          2,
          'Supino Comp TNG',
          { seriesQtd: 4, repsMin: 6, repsMax: 10, repsTexto: '6 a 10', rpeMin: 6, rpeMax: 7 },
          algo
            ? [
                [90, 10],
                [92.5, 8],
                [92.5, 8],
                [92.5, 7],
              ]
            : [],
        ),
        exercicio(
          e('remada'),
          3,
          'Remada curvada',
          { seriesQtd: 4, repsMin: 10, repsMax: 10, cargaKg: 70 },
          algo ? Array.from({ length: 4 }, () => [70, 10] as const) : [],
        ),
      ],
      {
        comentario: 'Desce controlado no agachamento, pausa curta no buraco.',
        feedback:
          algo && quando
            ? feedback(
                4,
                3,
                feito === 'parcial',
                feito === 'parcial'
                  ? 'Senti o joelho esquerdo na última série do agachamento.'
                  : 'Agachamento saiu leve.',
                quando,
              )
            : undefined,
      },
    ),
    dia(
      id,
      2,
      [
        exercicio(
          e('terra'),
          1,
          'Levantamento terra',
          {
            seriesQtd: 5,
            repsMin: 2,
            repsMax: 2,
            cargaKg: 180,
            rpeMin: 7,
            rpeMax: 7,
            equipamento: 'Cinto',
          },
          algo
            ? [
                [180, 2],
                [180, 2],
              ]
            : [],
        ),
        exercicio(e('inclinado'), 2, 'Supino inclinado com halteres', {
          seriesQtd: 4,
          seriesTexto: '4x8',
          repsMin: 8,
          repsMax: 8,
          cargaKg: 30,
          rpeMin: 8,
          rpeMax: 8,
        }),
        exercicio(
          e('prancha'),
          3,
          'Prancha',
          { seriesQtd: 3, repsTexto: '40seg', cargaTexto: 'PC', intervaloTexto: '60 s' },
          tudo
            ? [
                ['PC', 40],
                ['PC', 40],
                ['PC', 40],
              ]
            : [],
        ),
      ],
      {
        comentario: 'Foco em empurrar o chão no terra.',
        feedback: tudo && quando ? feedback(5, 3, false, 'Terra rápido.', quando) : undefined,
      },
    ),
    dia(
      id,
      3,
      [
        exercicio(
          e('pausado'),
          1,
          'Agachamento pausado',
          { seriesQtd: 8, repsMin: 2, repsMax: 2, rpeMin: 7, rpeMax: 8, equipamento: 'Cinto' },
          tudo ? Array.from({ length: 7 }, () => [140, 2] as const) : [],
        ),
        exercicio(e('swing'), 2, 'Swing com kettlebell', {
          seriesQtd: 3,
          repsMin: 15,
          repsMax: 15,
          cargaTexto: 'ktb amarelo',
        }),
      ],
      { feedback: tudo && quando ? feedback(3, 4, false, '', quando) : undefined },
    ),
    dia(id, 4, [], { descanso: true }),
  ];
  return {
    alunoId: 'aluno-demo',
    cicloId: 'ciclo-demo',
    registradoEm: algo ? quando : null,
    detalhe: {
      id,
      alunoId: 'aluno-demo',
      alunoNome: 'Aluno Demo',
      alunoAtivo: true,
      numero,
      rotuloAba: `Planilha ${numero}`,
      periodo: null,
      dataInicio: publicadaHa === null ? null : diasAtras(publicadaHa).slice(0, 10),
      publicadaEm: publicadaHa === null ? null : diasAtras(publicadaHa),
      ciclo: { id: 'ciclo-demo', nome: 'Base de força · bloco 2', objetivos: OBJETIVOS_DEMO },
      dias,
    },
  };
}

const OBJETIVOS_DEMO =
  'Subir o E1RM do agachamento e consolidar a técnica do supino com pausa até a competição de março.';

function semanaSimples(
  alunoId: string,
  nome: string,
  ativo: boolean,
  id: string,
  numero: number,
  publicadaHa: number,
): SemanaMock {
  return {
    alunoId,
    cicloId: null,
    registradoEm: null,
    detalhe: {
      id,
      alunoId,
      alunoNome: nome,
      alunoAtivo: ativo,
      numero,
      rotuloAba: `Planilha ${numero}`,
      periodo: null,
      dataInicio: null,
      publicadaEm: diasAtras(publicadaHa),
      ciclo: null,
      dias: [
        dia(id, 1, [
          exercicio(`${id}-e1`, 1, 'Agachamento', {
            seriesQtd: 4,
            repsMin: 6,
            repsMax: 6,
            rpeMin: 7,
            rpeMax: 7,
          }),
          exercicio(`${id}-e2`, 2, 'Supino', { seriesQtd: 4, repsMin: 8, repsMax: 8, cargaKg: 40 }),
        ]),
      ],
    },
  };
}

function semanasSeed(): SemanaMock[] {
  return [
    semanaDemo('semana-demo-1', 1, 16, 'tudo', 145),
    semanaDemo('semana-demo-2', 2, 9, 'tudo', 147.5),
    semanaDemo('semana-demo-3', 3, 2, 'parcial', 150),
    semanaDemo('semana-demo-4', 4, null, 'nada', 152.5),
    semanaSimples('aluna-sem-feedback', 'Bruna Exemplo', true, 'semana-bruna-1', 1, 22),
    semanaSimples('aluna-sem-feedback', 'Bruna Exemplo', true, 'semana-bruna-2', 2, 15),
    semanaSimples('aluna-sem-feedback', 'Bruna Exemplo', true, 'semana-bruna-3', 3, 8),
    semanaSimples('aluno-inativo', 'Aluno Inativo', false, 'semana-inativo-1', 1, 40),
  ];
}

interface SemanaGuardada {
  readonly cicloId: string;
  readonly numero: number;
  readonly conteudo: string;
  readonly publicada: boolean;
}

interface SemanaMock {
  alunoId: string;
  cicloId: string | null;
  /** Último registro do aluno no portal (ISO). */
  registradoEm: string | null;
  detalhe: SemanaDetalhe;
}

interface DadosSemana {
  numero: number;
  aba: string;
  publicar: boolean;
  data_inicio?: string | null;
  periodo?: string | null;
  dias: DadosDia[];
}

interface DadosDia {
  numero?: number;
  descanso?: boolean;
  comentario?: string | null;
  feedback: {
    satisfacao?: number | null;
    dificuldade?: number | null;
    incomodo?: boolean | null;
    ritmo_ok?: boolean | null;
    texto?: string;
  } | null;
  exercicios: DadosExercicio[];
}

interface DadosExercicio {
  posicao?: number;
  nome?: string;
  series_qtd?: number | null;
  series_texto?: string | null;
  reps_min?: number | null;
  reps_max?: number | null;
  reps_texto?: string | null;
  carga_kg?: number | null;
  carga_texto?: string | null;
  rpe_min?: number | null;
  rpe_max?: number | null;
  equipamento?: string | null;
  video_url?: string | null;
  intervalo_texto?: string | null;
  series: {
    numero?: number;
    carga_kg?: number | null;
    carga_texto?: string | null;
    reps?: number | null;
  }[];
}

@Injectable({ providedIn: 'root' })
export class TreinadorMockDb {
  readonly alunos: AlunoMock[] = ALUNOS_SEED.map((a) => ({ ...a }));
  readonly treinadores: Treinador[] = TREINADORES_SEED.map((t) => ({ ...t }));
  /** Quem está "logado" no painel da demonstração (testes trocam para treinador comum). */
  logado = { id: TREINADOR_DEMO_ID, admin: true };
  readonly ciclos = new Map<string, CicloResumo[]>([
    [
      'aluno-demo',
      [
        {
          id: 'ciclo-demo',
          nome: 'Base de força · bloco 2',
          dataInicio: diasAtras(16).slice(0, 10),
          qtdSemanas: 4,
          criadoEm: diasAtras(17),
        },
      ],
    ],
  ]);
  readonly objetivos = new Map<string, string>([['ciclo-demo', OBJETIVOS_DEMO]]);
  /** Conteúdo de cada semana importada (para a prévia saber o que muda). */
  readonly semanas = new Map<string, SemanaGuardada[]>();
  /** Semanas completas, como o painel mostra. */
  readonly detalhes: SemanaMock[] = semanasSeed();
  readonly marcas = new Map<string, MarcaAtual[]>([
    [
      'aluno-demo',
      [
        {
          levantamento: 'agachamento',
          cargaKg: 190,
          reps: 1,
          e1rmKg: 190,
          data: diasAtras(16).slice(0, 10),
        },
        {
          levantamento: 'supino',
          cargaKg: 125,
          reps: 1,
          e1rmKg: 125,
          data: diasAtras(16).slice(0, 10),
        },
        {
          levantamento: 'terra',
          cargaKg: 220,
          reps: 1,
          e1rmKg: 220,
          data: diasAtras(16).slice(0, 10),
        },
      ],
    ],
  ]);
  recomendacoes: string | null =
    'Respeite o peso ou o RPE proposto.\nRegistre peso e repetições de cada série logo depois de fazer.';
  /** Atraso simulado das chamadas (0 nos testes). */
  latenciaMs = 150;
  private sequencia = 0;

  espera(): Promise<void> {
    return new Promise((r) => setTimeout(r, this.latenciaMs));
  }

  novoId(prefixo: string): string {
    return `${prefixo}-${++this.sequencia}`;
  }

  aluno(id: string): AlunoMock {
    const a = this.alunos.find((x) => x.id === id);
    if (!a) throw ErrorAdapter.deCodigo('NAO_ENCONTRADO', NAO_ENCONTRADO_ALUNO);
    return a;
  }

  semana(id: string): SemanaMock {
    const s = this.detalhes.find((x) => x.detalhe.id === id);
    if (!s) throw ErrorAdapter.deCodigo('NAO_ENCONTRADO', NAO_ENCONTRADA_SEMANA);
    return s;
  }

  /** Mesma regra da view `alunos_painel`. */
  painel(a: AlunoMock): AlunoPainel {
    const semanas = this.detalhes.filter((s) => s.alunoId === a.id);
    const publicadas = semanas
      .filter((s) => s.detalhe.publicadaEm)
      .sort((x, y) => (y.detalhe.publicadaEm! < x.detalhe.publicadaEm! ? -1 : 1));
    const feedbacks = (s: SemanaMock) =>
      s.detalhe.dias.map((d) => d.feedback).filter((f): f is FeedbackSessao => f !== null);
    const ultimaComFeedback = publicadas.find((s) => feedbacks(s).length > 0)?.detalhe.publicadaEm;
    const limite = diasAtras(7);
    const semFeedback = publicadas.filter(
      (s) =>
        s.detalhe.publicadaEm! <= limite &&
        feedbacks(s).length === 0 &&
        (!ultimaComFeedback || s.detalhe.publicadaEm! > ultimaComFeedback),
    ).length;
    const incomodos = semanas
      .flatMap(feedbacks)
      .filter((f) => f.incomodo && f.enviadoEm && f.enviadoEm >= diasAtras(14))
      .map((f) => f.enviadoEm!)
      .sort();
    const treinos = semanas
      .map((s) => s.registradoEm)
      .filter((d): d is string => !!d)
      .sort();
    return {
      ...a,
      treinadorNome: this.treinadores.find((t) => t.perfilId === a.treinadorId)?.nome ?? null,
      podeAlterar: this.logado.admin || a.treinadorId === this.logado.id,
      ultimoTreino: treinos.at(-1) ?? null,
      semanasSemFeedback: semFeedback,
      ultimoIncomodo: incomodos.at(-1) ?? null,
      ultimaSemana: publicadas[0]
        ? { id: publicadas[0].detalhe.id, numero: publicadas[0].detalhe.numero }
        : null,
    };
  }

  /** Semana importada (jsonb da RPC) → semana completa do painel. */
  guardarImportada(a: AlunoMock, cicloId: string, s: DadosSemana, publicada: boolean): void {
    const existente = this.detalhes.find(
      (x) => x.alunoId === a.id && x.cicloId === cicloId && x.detalhe.numero === s.numero,
    );
    const id = existente?.detalhe.id ?? this.novoId('semana');
    const dias = s.dias.map((d, i): DiaDeTreino => {
      const numero = d.numero ?? i + 1;
      return {
        id: `${id}-d${numero}`,
        semanaId: id,
        numero,
        descanso: d.descanso ?? d.exercicios.length === 0,
        comentarioTreinador: d.comentario ?? null,
        feedback: d.feedback
          ? {
              satisfacao: d.feedback.satisfacao ?? null,
              dificuldade: d.feedback.dificuldade ?? null,
              incomodo: d.feedback.incomodo ?? null,
              ritmoOk: d.feedback.ritmo_ok ?? null,
              texto: d.feedback.texto ?? '',
              enviadoEm: new Date().toISOString(),
            }
          : null,
        exercicios: d.exercicios.map((e, j) => ({
          prescricao: {
            id: `${id}-d${numero}-e${j + 1}`,
            posicao: e.posicao ?? j + 1,
            nome: e.nome ?? `Exercício ${j + 1}`,
            seriesQtd: e.series_qtd ?? null,
            seriesTexto: e.series_texto ?? null,
            repsMin: e.reps_min ?? null,
            repsMax: e.reps_max ?? null,
            repsTexto: e.reps_texto ?? null,
            cargaKg: e.carga_kg ?? null,
            cargaTexto: e.carga_texto ?? null,
            rpeMin: e.rpe_min ?? null,
            rpeMax: e.rpe_max ?? null,
            equipamento: e.equipamento ?? null,
            intervaloTexto: e.intervalo_texto ?? null,
            videoUrl: e.video_url ?? null,
          },
          series: e.series.map((r, k) => ({
            numero: r.numero ?? k + 1,
            cargaKg: r.carga_kg ?? null,
            cargaTexto: r.carga_texto ?? null,
            reps: r.reps ?? null,
            feita: true,
          })),
          naoFeito: false,
        })),
      };
    });
    const ciclo = this.ciclos.get(a.id)?.find((c) => c.id === cicloId);
    const detalhe: SemanaDetalhe = {
      id,
      alunoId: a.id,
      alunoNome: a.nome,
      alunoAtivo: a.ativo,
      numero: s.numero,
      rotuloAba: s.aba,
      periodo: s.periodo ?? null,
      dataInicio: s.data_inicio ?? null,
      publicadaEm: publicada
        ? (existente?.detalhe.publicadaEm ?? new Date().toISOString())
        : (existente?.detalhe.publicadaEm ?? null),
      ciclo: {
        id: cicloId,
        nome: ciclo?.nome ?? null,
        objetivos: this.objetivos.get(cicloId) ?? null,
      },
      dias,
    };
    if (existente) existente.detalhe = detalhe;
    else this.detalhes.push({ alunoId: a.id, cicloId, registradoEm: null, detalhe });
  }
}

// ---------------------------------------------------------------------------
// Importação
// ---------------------------------------------------------------------------

function resumo(a: AlunoMock): AlunoResumo {
  return { id: a.id, nome: a.nome, email: a.email, categoria: a.categoria, ativo: a.ativo };
}

@Injectable()
export class ImportacaoMockRepository extends ImportacaoRepository {
  private readonly db = inject(TreinadorMockDb);

  async buscarAluno(alunoId: string): Promise<AlunoResumo> {
    await this.db.espera();
    return resumo(this.db.aluno(alunoId));
  }

  async listarCiclos(alunoId: string): Promise<CicloResumo[]> {
    return [...(this.db.ciclos.get(alunoId) ?? [])];
  }

  async simular(pedido: PedidoImportacao): Promise<RelatorioImportacao> {
    await this.db.espera();
    return this.processar(pedido, false);
  }

  async aplicar(pedido: PedidoImportacao): Promise<RelatorioImportacao> {
    await this.db.espera();
    return this.processar(pedido, true);
  }

  private processar(pedido: PedidoImportacao, gravar: boolean): RelatorioImportacao {
    const a = this.db.aluno(pedido.alunoId);
    const dados = pedido.dados as unknown as {
      ciclo: { id: string | null; objetivos?: string | null };
      semanas: DadosSemana[];
      recomendacoes: string | null;
    };
    const cicloId = dados.ciclo.id ?? (gravar ? this.db.novoId('ciclo') : 'ciclo-novo');
    const guardadas = this.db.semanas.get(a.id) ?? [];
    const avisos: string[] = [];

    const semanas = dados.semanas.map((s): RelatorioSemana => {
      const anterior = guardadas.find((g) => g.cicloId === cicloId && g.numero === s.numero);
      const conteudo = JSON.stringify(s.dias);
      const exercicios = s.dias.reduce((t, d) => t + d.exercicios.length, 0);
      const series = s.dias.reduce(
        (t, d) => t + d.exercicios.reduce((u, e) => u + e.series.length, 0),
        0,
      );
      let publicar = s.publicar && !anterior?.publicada;
      if (publicar && !a.ativo) {
        publicar = false;
        avisos.push(`Semana ${s.numero} gravada sem publicar: o aluno está desativado.`);
      }
      const igual = anterior?.conteudo === conteudo;
      return {
        numero: s.numero,
        aba: s.aba,
        semanaId: `semana-${a.id}-${s.numero}`,
        acao: anterior ? 'atualizada' : 'criada',
        publicada: publicar || !!anterior?.publicada,
        publicadaAgora: publicar,
        exerciciosCriados: anterior ? 0 : exercicios,
        exerciciosAlterados: anterior && !igual ? exercicios : 0,
        exerciciosIguais: igual ? exercicios : 0,
        exerciciosRemovidos: 0,
        seriesImportadas: anterior ? 0 : series,
        seriesAtualizadas: 0,
        seriesMantidasPortal: 0,
        feedbacksImportados: anterior ? 0 : s.dias.filter((d) => d.feedback).length,
        feedbacksMantidosPortal: 0,
      };
    });

    if (gravar) {
      if (!dados.ciclo.id) {
        const ciclos = this.db.ciclos.get(a.id) ?? [];
        this.db.ciclos.set(a.id, [
          {
            id: cicloId,
            nome: null,
            dataInicio: null,
            qtdSemanas: dados.semanas.length,
            criadoEm: new Date().toISOString(),
          },
          ...ciclos,
        ]);
      }
      if (dados.ciclo.objetivos) this.db.objetivos.set(cicloId, dados.ciclo.objetivos);
      const novas = dados.semanas.map((s, i) => ({
        cicloId,
        numero: s.numero,
        conteudo: JSON.stringify(s.dias),
        publicada: semanas[i].publicada,
      }));
      this.db.semanas.set(a.id, [
        ...guardadas.filter(
          (g) => !novas.some((n) => n.cicloId === g.cicloId && n.numero === g.numero),
        ),
        ...novas,
      ]);
      dados.semanas.forEach((s, i) =>
        this.db.guardarImportada(a, cicloId, s, semanas[i].publicada),
      );
      if (dados.recomendacoes) this.db.recomendacoes = dados.recomendacoes;
    }

    return {
      simulacao: !gravar,
      cicloCriado: !dados.ciclo.id,
      semanas,
      conflitos: [],
      divergencias: [],
      avisos,
      recomendacoesAtualizadas: !!dados.recomendacoes,
      precisaConfirmar: false,
    };
  }
}

// ---------------------------------------------------------------------------
// Alunos
// ---------------------------------------------------------------------------

@Injectable()
export class AlunosMockRepository extends AlunosRepository {
  private readonly db = inject(TreinadorMockDb);

  async listar(): Promise<AlunoPainel[]> {
    await this.db.espera();
    return [...this.db.alunos]
      .sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, 'pt-BR'))
      .map((a) => this.db.painel(a));
  }

  async buscar(alunoId: string): Promise<AlunoPainel> {
    await this.db.espera();
    return this.db.painel(this.db.aluno(alunoId));
  }

  async convidar(dados: DadosAluno): Promise<AlunoPainel> {
    await this.db.espera();
    this.conferirEmail(dados.email);
    const novo: AlunoMock = {
      id: this.db.novoId('aluno'),
      ...this.normalizar(dados),
      ativo: true,
      vinculado: false,
      desativadoEm: null,
      criadoEm: new Date().toISOString(),
      treinadorId: (this.db.logado.admin && dados.treinadorId) || this.db.logado.id,
    };
    this.db.alunos.push(novo);
    return this.db.painel(novo);
  }

  async alterar(alunoId: string, dados: DadosAluno): Promise<AlunoPainel> {
    await this.db.espera();
    const a = this.db.aluno(alunoId);
    const d = this.normalizar(dados);
    this.conferirEmail(d.email, alunoId);
    // Trocar o e-mail desfaz o vínculo (regra do banco).
    if (d.email !== a.email) a.vinculado = false;
    Object.assign(a, d);
    if (this.db.logado.admin && dados.treinadorId) a.treinadorId = dados.treinadorId;
    return this.db.painel(a);
  }

  async definirAtivo(alunoId: string, ativo: boolean): Promise<AlunoPainel> {
    await this.db.espera();
    const a = this.db.aluno(alunoId);
    a.ativo = ativo;
    a.desativadoEm = ativo ? null : new Date().toISOString();
    for (const s of this.db.detalhes.filter((x) => x.alunoId === alunoId)) {
      s.detalhe = { ...s.detalhe, alunoAtivo: ativo };
    }
    return this.db.painel(a);
  }

  private normalizar(d: DadosAluno) {
    const vazio = (t: string | null) => (t?.trim() ? t.trim() : null);
    return {
      nome: d.nome.trim(),
      email: d.email.trim().toLowerCase(),
      categoria: vazio(d.categoria),
      pesoCorporal: d.pesoCorporal,
      observacoes: vazio(d.observacoes),
    };
  }

  private conferirEmail(email: string, exceto?: string): void {
    const e = email.trim().toLowerCase();
    if (this.db.alunos.some((a) => a.email === e && a.id !== exceto)) {
      throw ErrorAdapter.deCodigo('CONFLITO', EMAIL_REPETIDO);
    }
  }
}

// ---------------------------------------------------------------------------
// Treinadores (só o mestre)
// ---------------------------------------------------------------------------

@Injectable()
export class TreinadoresMockRepository extends TreinadoresRepository {
  private readonly db = inject(TreinadorMockDb);

  async listar(): Promise<Treinador[]> {
    await this.db.espera();
    return this.db.treinadores
      .map((t) => ({
        ...t,
        alunos: this.db.alunos.filter((a) => t.perfilId && a.treinadorId === t.perfilId).length,
      }))
      .sort((a, b) => Number(b.admin) - Number(a.admin) || a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  async salvar(dados: DadosTreinador): Promise<void> {
    await this.db.espera();
    const email = dados.email.trim().toLowerCase();
    const existente = this.db.treinadores.find((t) => t.email === email);
    if (existente?.perfilId === this.db.logado.id && !dados.admin) {
      throw ErrorAdapter.deCodigo('CONFLITO', PROPRIO_ACESSO);
    }
    const nome = dados.nome?.trim() || email;
    if (existente) {
      Object.assign(existente, { nome, admin: dados.admin });
    } else {
      this.db.treinadores.push({ email, nome, admin: dados.admin, perfilId: null, alunos: 0 });
    }
  }

  async remover(email: string): Promise<void> {
    await this.db.espera();
    const t = this.db.treinadores.find((x) => x.email === email);
    if (!t) return;
    if (t.perfilId === this.db.logado.id) throw ErrorAdapter.deCodigo('CONFLITO', PROPRIO_ACESSO);
    if (t.perfilId && this.db.alunos.some((a) => a.treinadorId === t.perfilId)) {
      throw ErrorAdapter.deCodigo('CONFLITO', TREINADOR_COM_ALUNOS);
    }
    this.db.treinadores.splice(this.db.treinadores.indexOf(t), 1);
  }
}

// ---------------------------------------------------------------------------
// Acompanhamento
// ---------------------------------------------------------------------------

function resumoDaSemana(s: SemanaMock): SemanaResumo {
  const d = s.detalhe;
  const treino = d.dias.filter((x) => !x.descanso);
  const fbs = d.dias.map((x) => x.feedback).filter((f) => f !== null);
  return {
    id: d.id,
    cicloId: s.cicloId,
    numero: d.numero,
    rotuloAba: d.rotuloAba,
    periodo: d.periodo,
    dataInicio: d.dataInicio,
    publicadaEm: d.publicadaEm,
    diasDeTreino: treino.length,
    diasComRegistro: treino.filter(
      (x) => x.feedback !== null || x.exercicios.some((e) => e.series.length > 0),
    ).length,
    feedbacks: fbs.length,
    incomodo: fbs.some((f) => f.incomodo === true),
  };
}

@Injectable()
export class AcompanhamentoMockRepository extends AcompanhamentoRepository {
  private readonly db = inject(TreinadorMockDb);
  private sequencia = 0;

  async listarCiclos(alunoId: string): Promise<CicloComSemanas[]> {
    await this.db.espera();
    this.db.aluno(alunoId);
    const semanas = this.db.detalhes.filter((s) => s.alunoId === alunoId);
    const porNumero = (lista: SemanaMock[]) =>
      lista.map(resumoDaSemana).sort((a, b) => b.numero - a.numero);
    const ciclos: CicloComSemanas[] = (this.db.ciclos.get(alunoId) ?? []).map((c) => ({
      id: c.id,
      nome: c.nome,
      objetivos: this.db.objetivos.get(c.id) ?? null,
      dataInicio: c.dataInicio,
      criadoEm: c.criadoEm,
      semanas: porNumero(semanas.filter((s) => s.cicloId === c.id)),
    }));
    const soltas = semanas.filter((s) => !ciclos.some((c) => c.id === s.cicloId));
    if (soltas.length) {
      ciclos.push({
        id: null,
        nome: null,
        objetivos: null,
        dataInicio: null,
        criadoEm: null,
        semanas: porNumero(soltas),
      });
    }
    return ciclos;
  }

  async listarMarcas(alunoId: string): Promise<MarcaAtual[]> {
    return [...(this.db.marcas.get(alunoId) ?? [])];
  }

  async listarFeedbacksRecentes(alunoId: string, limite = 5): Promise<FeedbackRecente[]> {
    await this.db.espera();
    return this.db.detalhes
      .filter((s) => s.alunoId === alunoId)
      .flatMap((s) =>
        s.detalhe.dias
          .filter((d) => d.feedback)
          .map((d) => ({
            semanaId: s.detalhe.id,
            semanaNumero: s.detalhe.numero,
            diaNumero: d.numero,
            feedback: d.feedback!,
          })),
      )
      .sort((a, b) => ((b.feedback.enviadoEm ?? '') > (a.feedback.enviadoEm ?? '') ? 1 : -1))
      .slice(0, limite);
  }

  async buscarSemana(semanaId: string): Promise<SemanaDetalhe> {
    await this.db.espera();
    return structuredClone(this.db.semana(semanaId).detalhe);
  }

  async buscarSemanas(semanaIds: readonly string[]): Promise<SemanaDetalhe[]> {
    await this.db.espera();
    return semanaIds
      .map((id) => structuredClone(this.db.semana(id).detalhe))
      .sort((a, b) => a.numero - b.numero);
  }

  async buscarRecomendacoes(): Promise<string | null> {
    return this.db.recomendacoes;
  }

  async salvarComentario(diaId: string, comentario: string | null): Promise<void> {
    await this.db.espera();
    this.alterarDia(diaId, (d) => ({ ...d, comentarioTreinador: comentario?.trim() || null }));
  }

  async ajustarExercicio(exercicioId: string, ajuste: AjustePrescricao): Promise<void> {
    await this.db.espera();
    for (const s of this.db.detalhes) {
      for (const d of s.detalhe.dias) {
        if (d.exercicios.some((e) => e.prescricao.id === exercicioId)) {
          this.alterarDia(d.id, (dia) => ({
            ...dia,
            exercicios: dia.exercicios.map((e) =>
              e.prescricao.id === exercicioId
                ? { ...e, prescricao: { ...e.prescricao, ...ajuste } }
                : e,
            ),
          }));
          return;
        }
      }
    }
    throw ErrorAdapter.deCodigo('NAO_ENCONTRADO');
  }

  async adicionarExercicio(diaId: string, dados: AjustePrescricao): Promise<ExercicioDoDia> {
    await this.db.espera();
    const { nome = '', ...prescricao } = dados;
    let novo: ExercicioDoDia | undefined;
    this.alterarDia(diaId, (d) => {
      const posicao = Math.max(0, ...d.exercicios.map((e) => e.prescricao.posicao)) + 1;
      novo = exercicio(`${diaId}-e${posicao}-${++this.sequencia}`, posicao, nome, prescricao);
      return { ...d, exercicios: [...d.exercicios, novo] };
    });
    return novo!;
  }

  async removerExercicio(exercicioId: string): Promise<void> {
    await this.db.espera();
    for (const s of this.db.detalhes) {
      for (const d of s.detalhe.dias) {
        const e = d.exercicios.find((x) => x.prescricao.id === exercicioId);
        if (!e) continue;
        if (e.series.length > 0 || e.naoFeito)
          throw ErrorAdapter.deCodigo('CONFLITO', EXERCICIO_COM_REGISTRO);
        this.alterarDia(d.id, (dia) => ({
          ...dia,
          exercicios: dia.exercicios.filter((x) => x.prescricao.id !== exercicioId),
        }));
        return;
      }
    }
    throw ErrorAdapter.deCodigo('NAO_ENCONTRADO');
  }

  async definirPublicacao(semanaId: string, publicar: boolean): Promise<string | null> {
    await this.db.espera();
    const s = this.db.semana(semanaId);
    const aluno = this.db.aluno(s.alunoId);
    if (publicar && !aluno.ativo) throw ErrorAdapter.deCodigo('CONFLITO', ALUNO_INATIVO);
    const publicadaEm = publicar ? new Date().toISOString() : null;
    s.detalhe = { ...s.detalhe, publicadaEm };
    return publicadaEm;
  }

  private alterarDia(diaId: string, fn: (d: DiaDeTreino) => DiaDeTreino): void {
    const s = this.db.detalhes.find((x) => x.detalhe.dias.some((d) => d.id === diaId));
    if (!s) throw ErrorAdapter.deCodigo('NAO_ENCONTRADO');
    s.detalhe = { ...s.detalhe, dias: s.detalhe.dias.map((d) => (d.id === diaId ? fn(d) : d)) };
  }
}

/** Troca os repositórios do painel pelos de mock (modo demonstração). */
export function provideDadosTreinadorDemo(): Provider[] {
  return [
    { provide: ImportacaoRepository, useClass: ImportacaoMockRepository },
    { provide: AlunosRepository, useClass: AlunosMockRepository },
    { provide: AcompanhamentoRepository, useClass: AcompanhamentoMockRepository },
    { provide: CatalogoRepository, useClass: CatalogoMockRepository },
    { provide: TreinadoresRepository, useClass: TreinadoresMockRepository },
  ];
}
