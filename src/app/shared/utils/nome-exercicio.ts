/**
 * Nome de exercício para comparar e agrupar no histórico.
 *
 * Regra combinada com o Miguel (dúvida 13): cada nome conta separado
 * ("Agachamento livre" ≠ "Agachamento barra alta" ≠ "Agachamento máquina").
 * Só juntamos diferenças triviais: maiúsculas, acentos, espaços e pontuação no fim
 * ("Agachamento." = "agachamento"). O resto o treinador junta no catálogo.
 *
 * Espelha `private.nome_normalizado` do banco (migration da etapa 6): mudou aqui, mude lá.
 */
export function normalizarNomeExercicio(nome: string | null | undefined): string {
  return (nome ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\s.,;:!?]+$/, '');
}
