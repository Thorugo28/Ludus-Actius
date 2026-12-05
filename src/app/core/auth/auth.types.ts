export type Papel = 'treinador' | 'aluno';

export interface Perfil {
  readonly id: string;
  readonly nome: string;
  readonly email: string;
  readonly papel: Papel;
  /** Só para aluno: id em `alunos` e se está ativo (desativado só lê o histórico). */
  readonly alunoId?: string | null;
  readonly ativo?: boolean;
}

/** Sessão mínima que a interface precisa (vem do Supabase Auth). */
export interface Sessao {
  readonly usuarioId: string;
  readonly email: string;
}
