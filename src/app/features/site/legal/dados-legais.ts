/**
 * Dados das páginas /privacidade e /termos.
 *
 * RASCUNHO para revisão jurídica (o texto das páginas também). ÚNICO lugar para os dados do
 * controlador: campo `null` aparece na página como "a definir", destacado. Preencher tudo antes
 * de enviar o app para a verificação do Google.
 *
 * Regra do CREF: o site nunca cita treinador por nome. Se o controlador for pessoa física,
 * decidir com a revisão jurídica como identificá-lo sem quebrar essa regra.
 */
export const DADOS_LEGAIS: DadosLegais = {
  /** Como o serviço é chamado nos textos. */
  marca: 'Ludus Actius',
  /** Nome empresarial ou nome do responsável (controlador, LGPD art. 5º, VI). */
  controlador: 'Miguel Pita',
  /** CNPJ ou CPF do controlador. `null` = linha some das páginas (CPF não vai a público). */
  documento: null,
  /** E-mail para pedidos sobre dados pessoais (canal do titular, LGPD art. 18 e 41). */
  emailPrivacidade: 'consultorialudusactius@gmail.com',
  /** Cidade/UF, para endereço do controlador. */
  cidade: null,
  /** Por quanto tempo o histórico fica guardado depois do fim do acompanhamento. Sugestão: '5 anos'. */
  prazoGuardaAposFim: '1 ano',
  /** Data da versão em vigor (AAAA-MM-DD). Trocar sempre que o texto mudar. */
  atualizadoEm: '2026-12-07',
};

export interface DadosLegais {
  marca: string;
  controlador: string | null;
  documento: string | null;
  emailPrivacidade: string | null;
  cidade: string | null;
  prazoGuardaAposFim: string | null;
  atualizadoEm: string;
}

/** "2026-12-07" -> "7 de dezembro de 2026" (sem fuso: é uma data de calendário). */
export function dataPorExtenso(iso: string): string {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(ano, mes - 1, dia)));
}

/** mailto só para e-mail válido; senão null (a página mostra "a definir"). */
export function linkEmailPrivacidade(email: string | null): string | null {
  const limpo = email?.trim() ?? '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpo) ? `mailto:${limpo}` : null;
}
