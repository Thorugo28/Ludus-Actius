export type Papel = 'treinador' | 'aluno';

export interface Perfil {
  readonly id: string;
  readonly nome: string;
  readonly email: string;
  /** Papel principal (treinador vence aluno): área inicial depois do login. */
  readonly papel: Papel;
  /**
   * Preenchido quando a conta também é aluno (inclusive o treinador que treina a si mesmo):
   * id em `alunos` e se está ativo (desativado só lê o histórico).
   */
  readonly alunoId?: string | null;
  readonly ativo?: boolean;
  /** Treinador mestre: vê e altera todos os alunos e cuida da lista de treinadores. */
  readonly admin?: boolean;
}

/** Sessão mínima que a interface precisa (vem do Supabase Auth). */
export interface Sessao {
  readonly usuarioId: string;
  readonly email: string;
}

/** A conta pode entrar na área deste papel? (uma conta pode ter as duas). */
export function temPapel(perfil: Perfil | null | undefined, papel: Papel): boolean {
  if (!perfil) return false;
  return papel === 'treinador'
    ? perfil.papel === 'treinador'
    : perfil.papel === 'aluno' || !!perfil.alunoId;
}
