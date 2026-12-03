import { Levantamento } from '@shared/types/treino';

/**
 * Conteúdo fixo do portal (a planilha traz como texto estático).
 * Escala de RPE padrão por repetições em reserva; conferir o texto com o treinador.
 */
export const ESCALA_RPE: readonly { rpe: string; descricao: string }[] = [
  { rpe: '10', descricao: 'Esforço máximo. Não daria para fazer mais nenhuma repetição.' },
  {
    rpe: '9,5',
    descricao: 'Não daria para mais uma repetição, mas talvez um pouco mais de carga.',
  },
  { rpe: '9', descricao: 'Daria para fazer mais 1 repetição.' },
  { rpe: '8,5', descricao: 'Daria para fazer mais 1, talvez 2 repetições.' },
  { rpe: '8', descricao: 'Daria para fazer mais 2 repetições.' },
  { rpe: '7,5', descricao: 'Daria para fazer mais 2, talvez 3 repetições.' },
  { rpe: '7', descricao: 'Daria para fazer mais 3 repetições. Barra rápida com força.' },
  { rpe: '5–6', descricao: 'Daria para fazer mais 4 a 6 repetições.' },
  { rpe: '1–4', descricao: 'Esforço muito leve.' },
];

/** Percentuais da tabela de intensidade (100% a 50%). */
export const PERCENTUAIS_INTENSIDADE: readonly number[] = [
  100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50,
];

export const NOMES_LEVANTAMENTO: Readonly<Record<Levantamento, string>> = {
  agachamento: 'Agachamento',
  supino: 'Supino',
  terra: 'Terra',
};

export const ORDEM_LEVANTAMENTOS: readonly Levantamento[] = ['agachamento', 'supino', 'terra'];
