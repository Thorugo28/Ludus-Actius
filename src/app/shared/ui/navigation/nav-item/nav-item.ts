/** Item de navegação usado pela barra inferior e pela navegação lateral. */
export interface NavItem {
  readonly rota: string;
  readonly rotulo: string;
  /** Nome do ícone Material Symbols. */
  readonly icone: string;
  /** Ativo só com a rota exata (ex.: Início em /app). */
  readonly exato?: boolean;
}
