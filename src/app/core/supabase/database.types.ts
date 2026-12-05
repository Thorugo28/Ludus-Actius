export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      alunos: {
        Row: {
          ativo: boolean;
          atualizado_em: string;
          categoria: string | null;
          criado_em: string;
          desativado_em: string | null;
          email_convite: string;
          id: string;
          nome: string;
          observacoes: string | null;
          perfil_id: string | null;
          peso_corporal: number | null;
          treinador_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          atualizado_em?: string;
          categoria?: string | null;
          criado_em?: string;
          desativado_em?: string | null;
          email_convite: string;
          id?: string;
          nome: string;
          observacoes?: string | null;
          perfil_id?: string | null;
          peso_corporal?: number | null;
          treinador_id?: string;
        };
        Update: {
          ativo?: boolean;
          atualizado_em?: string;
          categoria?: string | null;
          criado_em?: string;
          desativado_em?: string | null;
          email_convite?: string;
          id?: string;
          nome?: string;
          observacoes?: string | null;
          perfil_id?: string | null;
          peso_corporal?: number | null;
          treinador_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'alunos_perfil_id_fkey';
            columns: ['perfil_id'];
            isOneToOne: true;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'alunos_treinador_id_fkey';
            columns: ['treinador_id'];
            isOneToOne: false;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
        ];
      };
      ciclos: {
        Row: {
          aluno_id: string;
          criado_em: string;
          data_fim: string | null;
          data_inicio: string | null;
          fase: string | null;
          id: string;
          nome: string | null;
          objetivos: string | null;
          total_semanas: number | null;
        };
        ComputedFields: never;
        Insert: {
          aluno_id: string;
          criado_em?: string;
          data_fim?: string | null;
          data_inicio?: string | null;
          fase?: string | null;
          id?: string;
          nome?: string | null;
          objetivos?: string | null;
          total_semanas?: number | null;
        };
        Update: {
          aluno_id?: string;
          criado_em?: string;
          data_fim?: string | null;
          data_inicio?: string | null;
          fase?: string | null;
          id?: string;
          nome?: string | null;
          objetivos?: string | null;
          total_semanas?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'ciclos_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ciclos_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos_painel';
            referencedColumns: ['id'];
          },
        ];
      };
      competicao_pedidas: {
        Row: {
          cenario: string;
          competicao_id: string;
          id: string;
          levantamento: string;
          percentual: number;
          tentativa: number;
        };
        ComputedFields: never;
        Insert: {
          cenario: string;
          competicao_id: string;
          id?: string;
          levantamento: string;
          percentual: number;
          tentativa: number;
        };
        Update: {
          cenario?: string;
          competicao_id?: string;
          id?: string;
          levantamento?: string;
          percentual?: number;
          tentativa?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'competicao_pedidas_competicao_id_fkey';
            columns: ['competicao_id'];
            isOneToOne: false;
            referencedRelation: 'competicoes';
            referencedColumns: ['id'];
          },
        ];
      };
      competicao_resultados: {
        Row: {
          carga_kg: number | null;
          competicao_id: string;
          id: string;
          levantamento: string;
          tentativa: number;
          valida: boolean | null;
        };
        ComputedFields: never;
        Insert: {
          carga_kg?: number | null;
          competicao_id: string;
          id?: string;
          levantamento: string;
          tentativa: number;
          valida?: boolean | null;
        };
        Update: {
          carga_kg?: number | null;
          competicao_id?: string;
          id?: string;
          levantamento?: string;
          tentativa?: number;
          valida?: boolean | null;
        };
        Relationships: [
          {
            foreignKeyName: 'competicao_resultados_competicao_id_fkey';
            columns: ['competicao_id'];
            isOneToOne: false;
            referencedRelation: 'competicoes';
            referencedColumns: ['id'];
          },
        ];
      };
      competicoes: {
        Row: {
          aluno_id: string;
          comentarios: string | null;
          criado_em: string;
          data: string | null;
          id: string;
          nome_evento: string | null;
          objetivos: string | null;
          observacoes: string | null;
        };
        ComputedFields: never;
        Insert: {
          aluno_id: string;
          comentarios?: string | null;
          criado_em?: string;
          data?: string | null;
          id?: string;
          nome_evento?: string | null;
          objetivos?: string | null;
          observacoes?: string | null;
        };
        Update: {
          aluno_id?: string;
          comentarios?: string | null;
          criado_em?: string;
          data?: string | null;
          id?: string;
          nome_evento?: string | null;
          objetivos?: string | null;
          observacoes?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'competicoes_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'competicoes_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos_painel';
            referencedColumns: ['id'];
          },
        ];
      };
      conteudo_referencia: {
        Row: {
          aluno_id: string | null;
          atualizado_em: string;
          conteudo: string;
          id: string;
          tipo: string;
          treinador_id: string;
        };
        ComputedFields: never;
        Insert: {
          aluno_id?: string | null;
          atualizado_em?: string;
          conteudo?: string;
          id?: string;
          tipo: string;
          treinador_id?: string;
        };
        Update: {
          aluno_id?: string | null;
          atualizado_em?: string;
          conteudo?: string;
          id?: string;
          tipo?: string;
          treinador_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'conteudo_referencia_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conteudo_referencia_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos_painel';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conteudo_referencia_treinador_id_fkey';
            columns: ['treinador_id'];
            isOneToOne: false;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
        ];
      };
      dias: {
        Row: {
          comentario_treinador: string | null;
          descanso: boolean;
          feito_em: string | null;
          id: string;
          numero: number;
          semana_id: string;
        };
        ComputedFields: never;
        Insert: {
          comentario_treinador?: string | null;
          descanso?: boolean;
          feito_em?: string | null;
          id?: string;
          numero: number;
          semana_id: string;
        };
        Update: {
          comentario_treinador?: string | null;
          descanso?: boolean;
          feito_em?: string | null;
          id?: string;
          numero?: number;
          semana_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'dias_semana_id_fkey';
            columns: ['semana_id'];
            isOneToOne: false;
            referencedRelation: 'alunos_painel';
            referencedColumns: ['ultima_semana_id'];
          },
          {
            foreignKeyName: 'dias_semana_id_fkey';
            columns: ['semana_id'];
            isOneToOne: false;
            referencedRelation: 'semanas';
            referencedColumns: ['id'];
          },
        ];
      };
      exercicios: {
        Row: {
          apelidos: string[];
          criado_em: string;
          id: string;
          levantamento_base: string | null;
          nome: string;
          nome_normalizado: string;
        };
        ComputedFields: never;
        Insert: {
          apelidos?: string[];
          criado_em?: string;
          id?: string;
          levantamento_base?: string | null;
          nome: string;
          nome_normalizado: string;
        };
        Update: {
          apelidos?: string[];
          criado_em?: string;
          id?: string;
          levantamento_base?: string | null;
          nome?: string;
          nome_normalizado?: string;
        };
        Relationships: [];
      };
      exercicios_prescritos: {
        Row: {
          carga_kg: number | null;
          carga_texto: string | null;
          dia_id: string;
          equipamento: string | null;
          exercicio_id: string | null;
          id: string;
          intervalo_texto: string | null;
          nao_feito: boolean;
          nome_original: string;
          posicao: number;
          reps_max: number | null;
          reps_min: number | null;
          reps_texto: string | null;
          rpe_max: number | null;
          rpe_min: number | null;
          series_qtd: number | null;
          series_texto: string | null;
          video_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          carga_kg?: number | null;
          carga_texto?: string | null;
          dia_id: string;
          equipamento?: string | null;
          exercicio_id?: string | null;
          id?: string;
          intervalo_texto?: string | null;
          nao_feito?: boolean;
          nome_original: string;
          posicao: number;
          reps_max?: number | null;
          reps_min?: number | null;
          reps_texto?: string | null;
          rpe_max?: number | null;
          rpe_min?: number | null;
          series_qtd?: number | null;
          series_texto?: string | null;
          video_url?: string | null;
        };
        Update: {
          carga_kg?: number | null;
          carga_texto?: string | null;
          dia_id?: string;
          equipamento?: string | null;
          exercicio_id?: string | null;
          id?: string;
          intervalo_texto?: string | null;
          nao_feito?: boolean;
          nome_original?: string;
          posicao?: number;
          reps_max?: number | null;
          reps_min?: number | null;
          reps_texto?: string | null;
          rpe_max?: number | null;
          rpe_min?: number | null;
          series_qtd?: number | null;
          series_texto?: string | null;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'exercicios_prescritos_dia_id_fkey';
            columns: ['dia_id'];
            isOneToOne: false;
            referencedRelation: 'dias';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'exercicios_prescritos_exercicio_id_fkey';
            columns: ['exercicio_id'];
            isOneToOne: false;
            referencedRelation: 'exercicios';
            referencedColumns: ['id'];
          },
        ];
      };
      feedback_sessao: {
        Row: {
          dia_id: string;
          dificuldade: number | null;
          enviado_em: string;
          id: string;
          incomodo: boolean | null;
          ritmo_ok: boolean | null;
          satisfacao: number | null;
          texto: string;
        };
        ComputedFields: never;
        Insert: {
          dia_id: string;
          dificuldade?: number | null;
          enviado_em?: string;
          id?: string;
          incomodo?: boolean | null;
          ritmo_ok?: boolean | null;
          satisfacao?: number | null;
          texto?: string;
        };
        Update: {
          dia_id?: string;
          dificuldade?: number | null;
          enviado_em?: string;
          id?: string;
          incomodo?: boolean | null;
          ritmo_ok?: boolean | null;
          satisfacao?: number | null;
          texto?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'feedback_sessao_dia_id_fkey';
            columns: ['dia_id'];
            isOneToOne: true;
            referencedRelation: 'dias';
            referencedColumns: ['id'];
          },
        ];
      };
      importacoes: {
        Row: {
          aluno_id: string;
          arquivo_nome: string;
          bruto: Json | null;
          criado_em: string;
          enviado_por: string | null;
          id: string;
          relatorio: Json | null;
          status: string;
          versao_template: string;
        };
        ComputedFields: never;
        Insert: {
          aluno_id: string;
          arquivo_nome: string;
          bruto?: Json | null;
          criado_em?: string;
          enviado_por?: string | null;
          id?: string;
          relatorio?: Json | null;
          status?: string;
          versao_template?: string;
        };
        Update: {
          aluno_id?: string;
          arquivo_nome?: string;
          bruto?: Json | null;
          criado_em?: string;
          enviado_por?: string | null;
          id?: string;
          relatorio?: Json | null;
          status?: string;
          versao_template?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'importacoes_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'importacoes_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos_painel';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'importacoes_enviado_por_fkey';
            columns: ['enviado_por'];
            isOneToOne: false;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
        ];
      };
      marcas_1rm: {
        Row: {
          aluno_id: string;
          carga_kg: number;
          criado_em: string;
          data: string;
          e1rm_kg: number | null;
          id: string;
          levantamento: string;
          observacao: string | null;
          origem: string;
          registrado_por: string | null;
          reps: number;
          semana_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          aluno_id: string;
          carga_kg: number;
          criado_em?: string;
          data?: string;
          e1rm_kg?: number | null;
          id?: string;
          levantamento: string;
          observacao?: string | null;
          origem: string;
          registrado_por?: string | null;
          reps?: number;
          semana_id?: string | null;
        };
        Update: {
          aluno_id?: string;
          carga_kg?: number;
          criado_em?: string;
          data?: string;
          e1rm_kg?: number | null;
          id?: string;
          levantamento?: string;
          observacao?: string | null;
          origem?: string;
          registrado_por?: string | null;
          reps?: number;
          semana_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'marcas_1rm_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'marcas_1rm_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos_painel';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'marcas_1rm_registrado_por_fkey';
            columns: ['registrado_por'];
            isOneToOne: false;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'marcas_1rm_semana_id_fkey';
            columns: ['semana_id'];
            isOneToOne: false;
            referencedRelation: 'alunos_painel';
            referencedColumns: ['ultima_semana_id'];
          },
          {
            foreignKeyName: 'marcas_1rm_semana_id_fkey';
            columns: ['semana_id'];
            isOneToOne: false;
            referencedRelation: 'semanas';
            referencedColumns: ['id'];
          },
        ];
      };
      perfis: {
        Row: {
          avatar_url: string | null;
          criado_em: string;
          email: string;
          id: string;
          nome: string;
          papel: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          criado_em?: string;
          email: string;
          id: string;
          nome?: string;
          papel?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          criado_em?: string;
          email?: string;
          id?: string;
          nome?: string;
          papel?: string | null;
        };
        Relationships: [];
      };
      semanas: {
        Row: {
          aluno_id: string;
          ciclo_id: string | null;
          criado_em: string;
          data_inicio: string | null;
          id: string;
          importacao_id: string | null;
          numero: number;
          periodo: string | null;
          publicada_em: string | null;
          rotulo_aba: string | null;
        };
        ComputedFields: never;
        Insert: {
          aluno_id: string;
          ciclo_id?: string | null;
          criado_em?: string;
          data_inicio?: string | null;
          id?: string;
          importacao_id?: string | null;
          numero: number;
          periodo?: string | null;
          publicada_em?: string | null;
          rotulo_aba?: string | null;
        };
        Update: {
          aluno_id?: string;
          ciclo_id?: string | null;
          criado_em?: string;
          data_inicio?: string | null;
          id?: string;
          importacao_id?: string | null;
          numero?: number;
          periodo?: string | null;
          publicada_em?: string | null;
          rotulo_aba?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'semanas_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'semanas_aluno_id_fkey';
            columns: ['aluno_id'];
            isOneToOne: false;
            referencedRelation: 'alunos_painel';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'semanas_ciclo_id_fkey';
            columns: ['ciclo_id'];
            isOneToOne: false;
            referencedRelation: 'ciclos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'semanas_importacao_id_fkey';
            columns: ['importacao_id'];
            isOneToOne: false;
            referencedRelation: 'importacoes';
            referencedColumns: ['id'];
          },
        ];
      };
      series_realizadas: {
        Row: {
          carga_kg: number | null;
          carga_texto: string | null;
          exercicio_prescrito_id: string;
          feita: boolean;
          id: string;
          numero_serie: number;
          origem: string;
          registrado_em: string;
          reps: number | null;
        };
        ComputedFields: never;
        Insert: {
          carga_kg?: number | null;
          carga_texto?: string | null;
          exercicio_prescrito_id: string;
          feita?: boolean;
          id?: string;
          numero_serie: number;
          origem?: string;
          registrado_em?: string;
          reps?: number | null;
        };
        Update: {
          carga_kg?: number | null;
          carga_texto?: string | null;
          exercicio_prescrito_id?: string;
          feita?: boolean;
          id?: string;
          numero_serie?: number;
          origem?: string;
          registrado_em?: string;
          reps?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'series_realizadas_exercicio_prescrito_id_fkey';
            columns: ['exercicio_prescrito_id'];
            isOneToOne: false;
            referencedRelation: 'exercicios_prescritos';
            referencedColumns: ['id'];
          },
        ];
      };
      treinadores_autorizados: {
        Row: {
          admin: boolean;
          criado_em: string;
          email: string;
          nome: string | null;
        };
        ComputedFields: never;
        Insert: {
          admin?: boolean;
          criado_em?: string;
          email: string;
          nome?: string | null;
        };
        Update: {
          admin?: boolean;
          criado_em?: string;
          email?: string;
          nome?: string | null;
        };
        Relationships: [];
      };
      volume_planejado: {
        Row: {
          ciclo_id: string;
          freq_semana: number | null;
          grupo: string;
          id: string;
          nome: string;
          semana_ordem: number;
          series_semana: number | null;
        };
        ComputedFields: never;
        Insert: {
          ciclo_id: string;
          freq_semana?: number | null;
          grupo: string;
          id?: string;
          nome: string;
          semana_ordem: number;
          series_semana?: number | null;
        };
        Update: {
          ciclo_id?: string;
          freq_semana?: number | null;
          grupo?: string;
          id?: string;
          nome?: string;
          semana_ordem?: number;
          series_semana?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'volume_planejado_ciclo_id_fkey';
            columns: ['ciclo_id'];
            isOneToOne: false;
            referencedRelation: 'ciclos';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      alunos_painel: {
        Row: {
          ativo: boolean;
          categoria: string | null;
          criado_em: string;
          desativado_em: string | null;
          email_convite: string;
          id: string;
          nome: string;
          observacoes: string | null;
          peso_corporal: number | null;
          pode_alterar: boolean | null;
          semanas_sem_feedback: number | null;
          treinador_id: string;
          treinador_nome: string | null;
          ultima_semana_id: string | null;
          ultima_semana_numero: number | null;
          ultimo_incomodo: string | null;
          ultimo_treino: string | null;
          vinculado: boolean | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'alunos_treinador_id_fkey';
            columns: ['treinador_id'];
            isOneToOne: false;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
        ];
      };
      exercicios_usados: {
        Row: {
          alunos: number | null;
          exercicio_id: string | null;
          nome: string | null;
          nome_normalizado: string | null;
          ocorrencias: number | null;
          ultimo_uso: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: 'exercicios_prescritos_exercicio_id_fkey';
            columns: ['exercicio_id'];
            isOneToOne: false;
            referencedRelation: 'exercicios';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      aplicar_importacao: {
        Args: {
          p_aluno_id: string;
          p_arquivo_nome: string;
          p_bruto?: Json;
          p_confirmar_conflitos?: boolean;
          p_dados: Json;
          p_simular?: boolean;
        };
        Returns: Json;
      };
      juntar_exercicios: {
        Args: { p_levantamento_base?: string; p_nome_principal: string; p_nomes: string[] };
        Returns: string;
      };
      listar_treinadores: {
        Args: Record<PropertyKey, never>;
        Returns: {
          admin: boolean;
          alunos: number;
          criado_em: string;
          email: string;
          nome: string;
          perfil_id: string;
        }[];
      };
      meu_acesso: {
        Args: Record<PropertyKey, never>;
        Returns: {
          admin: boolean;
          aluno_id: string;
          ativo: boolean;
          email: string;
          nome: string;
          papel: string;
          perfil_id: string;
          treinador: boolean;
        }[];
      };
      recomendacoes_do_aluno: { Args: { p_aluno_id: string }; Returns: string };
      registrar_exercicio: {
        Args: {
          p_alterar_intervalo?: boolean;
          p_exercicio_prescrito_id: string;
          p_intervalo_texto?: string;
          p_nao_feito?: boolean;
        };
        Returns: undefined;
      };
      remover_treinador: { Args: { p_email: string }; Returns: undefined };
      salvar_treinador: {
        Args: { p_admin?: boolean; p_email: string; p_nome?: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
