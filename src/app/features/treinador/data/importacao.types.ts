import { Json } from '@core/supabase/database.types';

/** Modelos da importação de planilha (painel do treinador). */

export interface AlunoResumo {
  readonly id: string;
  readonly nome: string;
  readonly email: string;
  readonly categoria: string | null;
  readonly ativo: boolean;
}

export interface CicloResumo {
  readonly id: string;
  readonly nome: string | null;
  readonly dataInicio: string | null;
  readonly qtdSemanas: number;
  readonly criadoEm: string;
}

/** O que vai para a RPC `aplicar_importacao` (jsonb em snake_case, montado por `montarDados`). */
export interface PedidoImportacao {
  readonly alunoId: string;
  readonly arquivoNome: string;
  readonly dados: Json;
  readonly bruto: Json | null;
}

export interface RelatorioSemana {
  readonly numero: number;
  readonly aba: string;
  readonly semanaId: string;
  readonly acao: 'criada' | 'atualizada';
  readonly publicada: boolean;
  readonly publicadaAgora: boolean;
  readonly exerciciosCriados: number;
  readonly exerciciosAlterados: number;
  readonly exerciciosIguais: number;
  readonly exerciciosRemovidos: number;
  readonly seriesImportadas: number;
  readonly seriesAtualizadas: number;
  readonly seriesMantidasPortal: number;
  readonly feedbacksImportados: number;
  readonly feedbacksMantidosPortal: number;
}

export interface ConflitoImportacao {
  readonly semana: number;
  readonly dia: number;
  readonly posicao: number;
  readonly tipo: 'trocou_exercicio' | 'sumiu';
  readonly nomePortal: string;
  readonly nomePlanilha: string | null;
  readonly seriesRegistradas: number;
}

export interface DivergenciaImportacao {
  readonly semana: number;
  readonly dia: number;
  readonly posicao: number;
  readonly exercicio: string;
  readonly serie: number;
  readonly portal: string;
  readonly planilha: string;
}

export interface RelatorioImportacao {
  readonly simulacao: boolean;
  readonly cicloCriado: boolean;
  readonly semanas: readonly RelatorioSemana[];
  readonly conflitos: readonly ConflitoImportacao[];
  readonly divergencias: readonly DivergenciaImportacao[];
  readonly avisos: readonly string[];
  readonly recomendacoesAtualizadas: boolean;
  readonly precisaConfirmar: boolean;
}

/** Escolhas do treinador na prévia. */
export interface EscolhasImportacao {
  /** null = criar um ciclo novo. */
  readonly cicloId: string | null;
  /** Por número de semana. */
  readonly semanas: Readonly<
    Record<number, { readonly importar: boolean; readonly publicar: boolean }>
  >;
  readonly atualizarRecomendacoes: boolean;
}
