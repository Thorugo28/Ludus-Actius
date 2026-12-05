/** Datas para leitura (pt-BR). Funções puras; `agora` entra como parâmetro nos testes. */

const DIA_MS = 24 * 60 * 60 * 1000;

function inicioDoDia(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** "hoje", "ontem", "há 3 dias", "há 2 semanas" ou a data (dd/mm/aaaa) depois de 8 semanas. */
export function dataRelativa(iso: string, agora: Date = new Date()): string {
  const data = new Date(iso);
  const dias = Math.round((inicioDoDia(agora) - inicioDoDia(data)) / DIA_MS);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 14) return `há ${dias} dias`;
  if (dias < 56) return `há ${Math.floor(dias / 7)} semanas`;
  return dataCurta(iso);
}

/** "05/12/2026". Aceita 'AAAA-MM-DD' (sem fuso) ou ISO completo. */
export function dataCurta(iso: string): string {
  const data = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return data.toLocaleDateString('pt-BR');
}
