import { Injectable, inject } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { TablesUpdate } from '@core/supabase/database.types';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';
import {
  LinhaDia,
  LinhaExercicio,
  LinhaFeedback,
  paraDia,
  paraExercicio,
  paraFeedback,
} from '@shared/types/treino.mapper';
import { ExercicioDoDia, Levantamento } from '@shared/types/treino';
import {
  AjustePrescricao,
  CicloComSemanas,
  FeedbackRecente,
  MarcaAtual,
  SemanaDetalhe,
  SemanaResumo,
} from './painel.types';

/** Dia completo, com o vídeo (que o aluno não precisa). */
export const SELECT_DIA_PAINEL = `id, semana_id, numero, descanso, comentario_treinador,
  exercicios_prescritos ( id, posicao, nome_original, series_qtd, series_texto, reps_min, reps_max,
    reps_texto, carga_kg, carga_texto, rpe_min, rpe_max, equipamento, intervalo_texto, video_url, nao_feito,
    series_realizadas ( numero_serie, carga_kg, carga_texto, reps, feita ) ),
  feedback_sessao ( satisfacao, dificuldade, incomodo, ritmo_ok, texto, enviado_em )`;

const SELECT_SEMANA = `id, aluno_id, numero, rotulo_aba, periodo, data_inicio, publicada_em,
  ciclos ( id, nome, objetivos ), alunos ( nome, ativo ), dias ( ${SELECT_DIA_PAINEL} )`;

export const NAO_ENCONTRADA_SEMANA = {
  title: 'Semana não encontrada',
  userMessage: 'Esta semana não existe ou não é de um aluno seu.',
};

export const EXERCICIO_COM_REGISTRO = {
  title: 'Exercício já registrado',
  userMessage: 'O aluno já registrou este exercício. Ajuste a prescrição em vez de remover.',
};

const SELECT_EXERCICIO = `id, posicao, nome_original, series_qtd, series_texto, reps_min, reps_max,
  reps_texto, carga_kg, carga_texto, rpe_min, rpe_max, equipamento, intervalo_texto, video_url, nao_feito`;

export const ALUNO_INATIVO = {
  title: 'Aluno desativado',
  userMessage: 'Aluno desativado não recebe semanas novas. Reative o aluno para publicar.',
};

/**
 * Acompanhamento de um aluno no painel: ciclos e semanas, marcas, feedbacks e a
 * semana completa (prescrição + registro). Também as edições do treinador na semana.
 * No modo demonstração, `provideDadosTreinadorDemo()`.
 */
@Injectable({ providedIn: 'root', useFactory: () => new AcompanhamentoSupabaseRepository() })
export abstract class AcompanhamentoRepository {
  /** Ciclos (mais novo primeiro) com as semanas resumidas; semanas sem ciclo num grupo à parte. */
  abstract listarCiclos(alunoId: string): Promise<CicloComSemanas[]>;
  /** Marca mais recente de cada levantamento. */
  abstract listarMarcas(alunoId: string): Promise<MarcaAtual[]>;
  abstract listarFeedbacksRecentes(alunoId: string, limite?: number): Promise<FeedbackRecente[]>;
  abstract buscarSemana(semanaId: string): Promise<SemanaDetalhe>;
  /** Várias semanas completas (exportação), na ordem do número. */
  abstract buscarSemanas(semanaIds: readonly string[]): Promise<SemanaDetalhe[]>;
  /** Recomendações do aluno (específicas ou, na falta, as gerais do treinador). */
  abstract buscarRecomendacoes(alunoId: string): Promise<string | null>;
  abstract salvarComentario(diaId: string, comentario: string | null): Promise<void>;
  abstract ajustarExercicio(exercicioId: string, ajuste: AjustePrescricao): Promise<void>;
  /** Novo exercício no fim do dia (o `nome` é obrigatório). Devolve o exercício criado. */
  abstract adicionarExercicio(diaId: string, dados: AjustePrescricao): Promise<ExercicioDoDia>;
  /** Remove um exercício sem registro do aluno; com registro, CONFLITO `EXERCICIO_COM_REGISTRO`. */
  abstract removerExercicio(exercicioId: string): Promise<void>;
  /** Publica (o aluno passa a ver) ou volta para rascunho. Devolve a nova data de publicação. */
  abstract definirPublicacao(semanaId: string, publicar: boolean): Promise<string | null>;
}

interface LinhaSemanaResumo {
  id: string;
  ciclo_id: string | null;
  numero: number;
  rotulo_aba: string | null;
  periodo: string | null;
  data_inicio: string | null;
  publicada_em: string | null;
  dias: {
    descanso: boolean;
    feedback_sessao: { incomodo: boolean | null } | { incomodo: boolean | null }[] | null;
    exercicios_prescritos: { series_realizadas: { numero_serie: number }[] }[];
  }[];
}

interface LinhaCiclo {
  id: string;
  nome: string | null;
  objetivos: string | null;
  data_inicio: string | null;
  criado_em: string;
}

interface LinhaSemana {
  id: string;
  aluno_id: string;
  numero: number;
  rotulo_aba: string | null;
  periodo: string | null;
  data_inicio: string | null;
  publicada_em: string | null;
  ciclos: { id: string; nome: string | null; objetivos: string | null } | null;
  alunos: { nome: string; ativo: boolean } | null;
  dias: LinhaDia[];
}

const umOuNenhum = <T>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export function paraSemanaResumo(l: LinhaSemanaResumo): SemanaResumo {
  const treino = l.dias.filter((d) => !d.descanso);
  const fbs = l.dias.map((d) => umOuNenhum(d.feedback_sessao)).filter((f) => f !== null);
  return {
    id: l.id,
    cicloId: l.ciclo_id,
    numero: l.numero,
    rotuloAba: l.rotulo_aba,
    periodo: l.periodo,
    dataInicio: l.data_inicio,
    publicadaEm: l.publicada_em,
    diasDeTreino: treino.length,
    diasComRegistro: treino.filter(
      (d) =>
        umOuNenhum(d.feedback_sessao) !== null ||
        d.exercicios_prescritos.some((e) => e.series_realizadas.length > 0),
    ).length,
    feedbacks: fbs.length,
    incomodo: fbs.some((f) => f.incomodo === true),
  };
}

/** Agrupa as semanas nos ciclos (mais novo primeiro); semanas sem ciclo vão para o fim. */
export function agruparPorCiclo(
  ciclos: readonly LinhaCiclo[],
  semanas: readonly SemanaResumo[],
): CicloComSemanas[] {
  const ordenar = (lista: SemanaResumo[]) => lista.sort((a, b) => b.numero - a.numero);
  const grupos: CicloComSemanas[] = ciclos.map((c) => ({
    id: c.id,
    nome: c.nome,
    objetivos: c.objetivos,
    dataInicio: c.data_inicio,
    criadoEm: c.criado_em,
    semanas: ordenar(semanas.filter((s) => s.cicloId === c.id)),
  }));
  const soltas = semanas.filter((s) => !s.cicloId || !ciclos.some((c) => c.id === s.cicloId));
  if (soltas.length) {
    grupos.push({
      id: null,
      nome: null,
      objetivos: null,
      dataInicio: null,
      criadoEm: null,
      semanas: ordenar([...soltas]),
    });
  }
  return grupos;
}

export function paraSemanaDetalhe(l: LinhaSemana): SemanaDetalhe {
  return {
    id: l.id,
    alunoId: l.aluno_id,
    alunoNome: l.alunos?.nome ?? '',
    alunoAtivo: l.alunos?.ativo ?? false,
    numero: l.numero,
    rotuloAba: l.rotulo_aba,
    periodo: l.periodo,
    dataInicio: l.data_inicio,
    publicadaEm: l.publicada_em,
    ciclo: l.ciclos,
    dias: [...(l.dias ?? [])].sort((a, b) => a.numero - b.numero).map(paraDia),
  };
}

/** Ajuste (camelCase) → colunas de `exercicios_prescritos`. Só manda o que veio. */
export function paraAjusteLinha(a: AjustePrescricao): TablesUpdate<'exercicios_prescritos'> {
  const mapa: Record<keyof AjustePrescricao, string> = {
    nome: 'nome_original',
    seriesQtd: 'series_qtd',
    seriesTexto: 'series_texto',
    repsMin: 'reps_min',
    repsMax: 'reps_max',
    repsTexto: 'reps_texto',
    cargaKg: 'carga_kg',
    cargaTexto: 'carga_texto',
    rpeMin: 'rpe_min',
    rpeMax: 'rpe_max',
    equipamento: 'equipamento',
    intervaloTexto: 'intervalo_texto',
  };
  const linha: Record<string, unknown> = {};
  for (const [chave, valor] of Object.entries(a)) {
    if (valor !== undefined) linha[mapa[chave as keyof AjustePrescricao]] = valor;
  }
  return linha as TablesUpdate<'exercicios_prescritos'>;
}

@Injectable()
export class AcompanhamentoSupabaseRepository extends AcompanhamentoRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async listarCiclos(alunoId: string): Promise<CicloComSemanas[]> {
    const [ciclos, semanas] = await Promise.all([
      this.client
        .from('ciclos')
        .select('id, nome, objetivos, data_inicio, criado_em')
        .eq('aluno_id', alunoId)
        .order('criado_em', { ascending: false }),
      this.client
        .from('semanas')
        .select(
          `id, ciclo_id, numero, rotulo_aba, periodo, data_inicio, publicada_em,
           dias ( descanso, feedback_sessao ( incomodo ), exercicios_prescritos ( series_realizadas ( numero_serie ) ) )`,
        )
        .eq('aluno_id', alunoId)
        .order('numero', { ascending: false }),
    ]);
    if (ciclos.error) throw ciclos.error;
    if (semanas.error) throw semanas.error;
    return agruparPorCiclo(
      (ciclos.data ?? []) as LinhaCiclo[],
      ((semanas.data ?? []) as unknown as LinhaSemanaResumo[]).map(paraSemanaResumo),
    );
  }

  async listarMarcas(alunoId: string): Promise<MarcaAtual[]> {
    const { data, error } = await this.client
      .from('marcas_1rm')
      .select('levantamento, carga_kg, reps, e1rm_kg, data')
      .eq('aluno_id', alunoId)
      .order('data', { ascending: false })
      .order('criado_em', { ascending: false });
    if (error) throw error;
    const vistas = new Set<string>();
    const marcas: MarcaAtual[] = [];
    for (const m of data ?? []) {
      if (vistas.has(m.levantamento)) continue;
      vistas.add(m.levantamento);
      marcas.push({
        levantamento: m.levantamento as Levantamento,
        cargaKg: Number(m.carga_kg),
        reps: m.reps,
        e1rmKg: m.e1rm_kg === null ? null : Number(m.e1rm_kg),
        data: m.data,
      });
    }
    return marcas;
  }

  async listarFeedbacksRecentes(alunoId: string, limite = 5): Promise<FeedbackRecente[]> {
    const { data, error } = await this.client
      .from('feedback_sessao')
      .select(
        'satisfacao, dificuldade, incomodo, ritmo_ok, texto, enviado_em, dias!inner ( numero, semanas!inner ( id, numero, aluno_id ) )',
      )
      .eq('dias.semanas.aluno_id', alunoId)
      .order('enviado_em', { ascending: false })
      .limit(limite);
    if (error) throw error;
    type Linha = LinhaFeedback & {
      dias: { numero: number; semanas: { id: string; numero: number } };
    };
    return ((data ?? []) as unknown as Linha[]).map((l) => ({
      semanaId: l.dias.semanas.id,
      semanaNumero: l.dias.semanas.numero,
      diaNumero: l.dias.numero,
      feedback: paraFeedback(l),
    }));
  }

  async buscarSemana(semanaId: string): Promise<SemanaDetalhe> {
    const { data, error } = await this.client
      .from('semanas')
      .select(SELECT_SEMANA)
      .eq('id', semanaId)
      .maybeSingle();
    if (error && error.code !== '22P02') throw error;
    if (!data) throw ErrorAdapter.deCodigo('NAO_ENCONTRADO', NAO_ENCONTRADA_SEMANA);
    return paraSemanaDetalhe(data as unknown as LinhaSemana);
  }

  async buscarSemanas(semanaIds: readonly string[]): Promise<SemanaDetalhe[]> {
    if (semanaIds.length === 0) return [];
    const { data, error } = await this.client
      .from('semanas')
      .select(SELECT_SEMANA)
      .in('id', [...semanaIds])
      .order('numero');
    if (error) throw error;
    return ((data ?? []) as unknown as LinhaSemana[]).map(paraSemanaDetalhe);
  }

  async buscarRecomendacoes(alunoId: string): Promise<string | null> {
    const { data, error } = await this.client
      .from('conteudo_referencia')
      .select('aluno_id, conteudo, atualizado_em')
      .eq('tipo', 'recomendacoes')
      .or(`aluno_id.eq.${alunoId},aluno_id.is.null`)
      .order('atualizado_em', { ascending: false });
    if (error) throw error;
    const linhas = data ?? [];
    const escolhida = linhas.find((l) => l.aluno_id === alunoId) ?? linhas.find((l) => !l.aluno_id);
    return escolhida?.conteudo.trim() || null;
  }

  async salvarComentario(diaId: string, comentario: string | null): Promise<void> {
    const { error } = await this.client
      .from('dias')
      .update({ comentario_treinador: comentario?.trim() || null })
      .eq('id', diaId);
    if (error) throw error;
  }

  async ajustarExercicio(exercicioId: string, ajuste: AjustePrescricao): Promise<void> {
    const { error } = await this.client
      .from('exercicios_prescritos')
      .update(paraAjusteLinha(ajuste))
      .eq('id', exercicioId);
    if (error) throw error;
  }

  async adicionarExercicio(diaId: string, dados: AjustePrescricao): Promise<ExercicioDoDia> {
    const ultimo = await this.client
      .from('exercicios_prescritos')
      .select('posicao')
      .eq('dia_id', diaId)
      .order('posicao', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (ultimo.error) throw ultimo.error;
    const { data, error } = await this.client
      .from('exercicios_prescritos')
      .insert({
        ...paraAjusteLinha(dados),
        nome_original: dados.nome ?? '',
        dia_id: diaId,
        posicao: (ultimo.data?.posicao ?? 0) + 1,
      })
      .select(SELECT_EXERCICIO)
      .single();
    if (error) throw error;
    return paraExercicio({
      ...(data as Omit<LinhaExercicio, 'series_realizadas'>),
      series_realizadas: [],
    });
  }

  async removerExercicio(exercicioId: string): Promise<void> {
    const registro = await this.client
      .from('series_realizadas')
      .select('id')
      .eq('exercicio_prescrito_id', exercicioId)
      .limit(1);
    if (registro.error) throw registro.error;
    if ((registro.data ?? []).length > 0)
      throw ErrorAdapter.deCodigo('CONFLITO', EXERCICIO_COM_REGISTRO);
    const { error } = await this.client
      .from('exercicios_prescritos')
      .delete()
      .eq('id', exercicioId)
      .eq('nao_feito', false);
    if (error) throw error;
  }

  async definirPublicacao(semanaId: string, publicar: boolean): Promise<string | null> {
    const { data, error } = await this.client
      .from('semanas')
      .update({ publicada_em: publicar ? new Date().toISOString() : null })
      .eq('id', semanaId)
      .select('publicada_em')
      .single();
    if (error) {
      if (error.hint === 'ALUNO_INATIVO') throw ErrorAdapter.deCodigo('CONFLITO', ALUNO_INATIVO);
      throw error;
    }
    return data.publicada_em;
  }
}
