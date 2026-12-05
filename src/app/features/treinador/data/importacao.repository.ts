import { Injectable, inject } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';
import { paraRelatorio } from './importacao.mapper';
import {
  AlunoResumo,
  CicloResumo,
  PedidoImportacao,
  RelatorioImportacao,
} from './importacao.types';

export const NAO_ENCONTRADO_ALUNO = {
  title: 'Aluno não encontrado',
  userMessage: 'Este aluno não existe ou não é seu.',
};

/**
 * Dados da tela de importar planilha. Padrão: Supabase (a gravação é toda na RPC
 * `aplicar_importacao`, numa transação). No modo demonstração, `provideDadosTreinadorDemo()`.
 */
@Injectable({ providedIn: 'root', useFactory: () => new ImportacaoSupabaseRepository() })
export abstract class ImportacaoRepository {
  abstract buscarAluno(alunoId: string): Promise<AlunoResumo>;
  /** Ciclos do aluno, do mais novo para o mais antigo. */
  abstract listarCiclos(alunoId: string): Promise<CicloResumo[]>;
  /** Prévia: a RPC faz tudo e desfaz no fim. */
  abstract simular(pedido: PedidoImportacao): Promise<RelatorioImportacao>;
  abstract aplicar(
    pedido: PedidoImportacao,
    confirmarConflitos: boolean,
  ): Promise<RelatorioImportacao>;
}

interface LinhaCiclo {
  id: string;
  nome: string | null;
  data_inicio: string | null;
  criado_em: string;
  semanas: { count: number }[];
}

@Injectable()
export class ImportacaoSupabaseRepository extends ImportacaoRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async buscarAluno(alunoId: string): Promise<AlunoResumo> {
    const { data, error } = await this.client
      .from('alunos')
      .select('id, nome, email_convite, categoria, ativo')
      .eq('id', alunoId)
      .maybeSingle();
    if (error && error.code !== '22P02') throw error;
    if (!data) throw ErrorAdapter.deCodigo('NAO_ENCONTRADO', NAO_ENCONTRADO_ALUNO);
    return {
      id: data.id,
      nome: data.nome,
      email: data.email_convite,
      categoria: data.categoria,
      ativo: data.ativo,
    };
  }

  async listarCiclos(alunoId: string): Promise<CicloResumo[]> {
    const { data, error } = await this.client
      .from('ciclos')
      .select('id, nome, data_inicio, criado_em, semanas ( count )')
      .eq('aluno_id', alunoId)
      .order('criado_em', { ascending: false });
    if (error) throw error;
    return ((data ?? []) as unknown as LinhaCiclo[]).map((c) => ({
      id: c.id,
      nome: c.nome,
      dataInicio: c.data_inicio,
      criadoEm: c.criado_em,
      qtdSemanas: c.semanas[0]?.count ?? 0,
    }));
  }

  simular(pedido: PedidoImportacao): Promise<RelatorioImportacao> {
    return this.chamar(pedido, true, false);
  }

  aplicar(pedido: PedidoImportacao, confirmarConflitos: boolean): Promise<RelatorioImportacao> {
    return this.chamar(pedido, false, confirmarConflitos);
  }

  private async chamar(
    pedido: PedidoImportacao,
    simular: boolean,
    confirmar: boolean,
  ): Promise<RelatorioImportacao> {
    const { data, error } = await this.client.rpc('aplicar_importacao', {
      p_aluno_id: pedido.alunoId,
      p_arquivo_nome: pedido.arquivoNome,
      p_dados: pedido.dados,
      // O bruto só interessa quando grava (auditoria); na prévia não precisa trafegar.
      p_bruto: simular ? undefined : (pedido.bruto ?? undefined),
      p_simular: simular,
      p_confirmar_conflitos: confirmar,
    });
    if (error) {
      if (error.hint === 'CONFLITO_IMPORTACAO') {
        throw ErrorAdapter.deCodigo('CONFLITO', {
          title: 'Confirme os conflitos',
          userMessage: error.message,
          technicalMessage: error.message,
        });
      }
      throw error;
    }
    return paraRelatorio(data);
  }
}
