export type Papel = 'treinador' | 'aluno';

export interface Perfil {
  readonly id: string;
  readonly nome: string;
  readonly email: string;
  readonly papel: Papel;
}

/** Sessão mínima que a interface precisa. Na etapa 3 vem do Supabase Auth. */
export interface Sessao {
  readonly usuarioId: string;
  readonly email: string;
}
