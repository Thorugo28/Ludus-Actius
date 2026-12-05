import { Injectable, inject } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';
import { Tables } from '@core/supabase/database.types';
import { AlunoPainel, DadosAluno } from './painel.types';

export const EMAIL_REPETIDO = {
  title: 'E-mail já cadastrado',
  userMessage: 'Já existe um aluno com este e-mail Google.',
};

export const NAO_ENCONTRADO_ALUNO_PAINEL = {
  title: 'Aluno não encontrado',
  userMessage: 'Este aluno não existe ou você não tem acesso a ele.',
};

export const RESPONSAVEL_INVALIDO = {
  title: 'Responsável inválido',
  userMessage: 'O responsável precisa ser um treinador que já entrou no portal.',
};

/**
 * Alunos que o treinador logado vê (todos; altera só os dele, ou todos se for o mestre):
 * lista com indicadores
 * (view `alunos_painel`), convite, edição e desativação (regras da etapa 3, no banco).
 * No modo demonstração, `provideDadosTreinadorDemo()`.
 */
@Injectable({ providedIn: 'root', useFactory: () => new AlunosSupabaseRepository() })
export abstract class AlunosRepository {
  abstract listar(): Promise<AlunoPainel[]>;
  abstract buscar(alunoId: string): Promise<AlunoPainel>;
  /** Convite: o vínculo com a conta Google acontece no 1º login do aluno. */
  abstract convidar(dados: DadosAluno): Promise<AlunoPainel>;
  abstract alterar(alunoId: string, dados: DadosAluno): Promise<AlunoPainel>;
  /** Desativado continua vendo o histórico, mas não recebe semanas novas nem registra. */
  abstract definirAtivo(alunoId: string, ativo: boolean): Promise<AlunoPainel>;
}

type LinhaPainel = Tables<'alunos_painel'>;

const COLUNAS =
  'id, nome, email_convite, categoria, peso_corporal, observacoes, ativo, vinculado, desativado_em, criado_em, ultimo_treino, semanas_sem_feedback, ultimo_incomodo, ultima_semana_id, ultima_semana_numero, treinador_id, treinador_nome, pode_alterar';

export function paraAlunoPainel(l: LinhaPainel): AlunoPainel {
  return {
    id: l.id ?? '',
    nome: l.nome ?? '',
    email: l.email_convite ?? '',
    categoria: l.categoria,
    pesoCorporal: l.peso_corporal === null ? null : Number(l.peso_corporal),
    observacoes: l.observacoes,
    ativo: l.ativo ?? false,
    vinculado: l.vinculado ?? false,
    desativadoEm: l.desativado_em,
    criadoEm: l.criado_em ?? '',
    ultimoTreino: l.ultimo_treino,
    semanasSemFeedback: l.semanas_sem_feedback ?? 0,
    ultimoIncomodo: l.ultimo_incomodo,
    ultimaSemana:
      l.ultima_semana_id && l.ultima_semana_numero !== null
        ? { id: l.ultima_semana_id, numero: l.ultima_semana_numero }
        : null,
    treinadorId: l.treinador_id ?? '',
    treinadorNome: l.treinador_nome,
    podeAlterar: l.pode_alterar ?? false,
  };
}

/** Campos do formulário → colunas de `alunos` (e-mail em minúsculas, como o banco exige). */
export function paraLinhaAluno(d: DadosAluno) {
  const vazio = (t: string | null) => (t?.trim() ? t.trim() : null);
  return {
    nome: d.nome.trim(),
    email_convite: d.email.trim().toLowerCase(),
    categoria: vazio(d.categoria),
    peso_corporal: d.pesoCorporal,
    observacoes: vazio(d.observacoes),
    // Só vai quando o treinador mestre escolheu; sem ele o banco usa quem cadastra.
    ...(d.treinadorId ? { treinador_id: d.treinadorId } : {}),
  };
}

@Injectable()
export class AlunosSupabaseRepository extends AlunosRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async listar(): Promise<AlunoPainel[]> {
    const { data, error } = await this.client
      .from('alunos_painel')
      .select(COLUNAS)
      .order('ativo', { ascending: false })
      .order('nome');
    if (error) throw error;
    return (data ?? []).map(paraAlunoPainel);
  }

  async buscar(alunoId: string): Promise<AlunoPainel> {
    const { data, error } = await this.client
      .from('alunos_painel')
      .select(COLUNAS)
      .eq('id', alunoId)
      .maybeSingle();
    if (error && error.code !== '22P02') throw error;
    if (!data) throw ErrorAdapter.deCodigo('NAO_ENCONTRADO', NAO_ENCONTRADO_ALUNO_PAINEL);
    return paraAlunoPainel(data);
  }

  async convidar(dados: DadosAluno): Promise<AlunoPainel> {
    const { data, error } = await this.client
      .from('alunos')
      .insert(paraLinhaAluno(dados))
      .select('id')
      .single();
    if (error) throw this.erroDeGravacao(error);
    return this.buscar(data.id);
  }

  async alterar(alunoId: string, dados: DadosAluno): Promise<AlunoPainel> {
    const { error } = await this.client
      .from('alunos')
      .update(paraLinhaAluno(dados))
      .eq('id', alunoId);
    if (error) throw this.erroDeGravacao(error);
    return this.buscar(alunoId);
  }

  async definirAtivo(alunoId: string, ativo: boolean): Promise<AlunoPainel> {
    const { error } = await this.client.from('alunos').update({ ativo }).eq('id', alunoId);
    if (error) throw error;
    return this.buscar(alunoId);
  }

  private erroDeGravacao(error: { code?: string; hint?: string }): unknown {
    if (error.code === '23505') return ErrorAdapter.deCodigo('CONFLITO', EMAIL_REPETIDO);
    if (error.hint === 'RESPONSAVEL_INVALIDO') {
      return ErrorAdapter.deCodigo('DADOS_INVALIDOS', RESPONSAVEL_INVALIDO);
    }
    return error;
  }
}
