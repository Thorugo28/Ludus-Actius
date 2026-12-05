/**
 * Contatos do site público (seção "Faça parte" da home).
 *
 * ÚNICO lugar para trocar os dados quando o Miguel passar os definitivos.
 * Canal com `null` aparece como "Em breve" (sem link).
 * - whatsapp: como deve aparecer na tela, com DDD. Ex.: '(11) 95555-0123'
 * - instagram: o usuário, com ou sem @. Ex.: '@ludusactius'
 * - email: endereço completo. Ex.: 'contato@ludusactius.com.br'
 */
export const CONTATO_SITE: ContatoSite = {
  whatsapp: null,
  instagram: null,
  email: null,
};

/** Mensagem que já vem escrita quando a pessoa abre o WhatsApp pelo site. */
export const MENSAGEM_WHATSAPP = 'Olá! Quero saber mais sobre a consultoria do Ludus.';

export interface ContatoSite {
  whatsapp: string | null;
  instagram: string | null;
  email: string | null;
}

export type CanalContatoId = 'whatsapp' | 'instagram' | 'email';

export interface CanalContato {
  id: CanalContatoId;
  rotulo: string;
  /** Texto mostrado; null = ainda não definido. */
  valor: string | null;
  href: string | null;
  /** Abre em nova aba (WhatsApp e Instagram; e-mail não). */
  externo: boolean;
}

/** wa.me exige só dígitos com DDI; número brasileiro sem DDI (10 ou 11 dígitos) ganha o 55. */
export function linkWhatsapp(numero: string, mensagem = MENSAGEM_WHATSAPP): string | null {
  const digitos = numero.replace(/\D/g, '');
  if (digitos.length < 10) return null;
  const comDdi = digitos.length <= 11 ? `55${digitos}` : digitos;
  return `https://wa.me/${comDdi}?text=${encodeURIComponent(mensagem)}`;
}

export function usuarioInstagram(usuario: string): string | null {
  const limpo = usuario.trim().replace(/^@/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(limpo) ? limpo : null;
}

export function linkEmail(email: string): string | null {
  const limpo = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpo) ? `mailto:${limpo}` : null;
}

/** Canais na ordem da tela. Valor inválido conta como "Em breve" (não gera link quebrado). */
export function canaisDeContato(contato: ContatoSite): CanalContato[] {
  const whatsapp = contato.whatsapp?.trim() || null;
  const hrefWhatsapp = whatsapp ? linkWhatsapp(whatsapp) : null;

  const usuario = contato.instagram ? usuarioInstagram(contato.instagram) : null;

  const email = contato.email?.trim() || null;
  const hrefEmail = email ? linkEmail(email) : null;

  return [
    {
      id: 'whatsapp',
      rotulo: 'WhatsApp',
      valor: hrefWhatsapp ? whatsapp : null,
      href: hrefWhatsapp,
      externo: true,
    },
    {
      id: 'instagram',
      rotulo: 'Instagram',
      valor: usuario ? `@${usuario}` : null,
      href: usuario ? `https://www.instagram.com/${usuario}/` : null,
      externo: true,
    },
    {
      id: 'email',
      rotulo: 'E-mail',
      valor: hrefEmail ? email : null,
      href: hrefEmail,
      externo: false,
    },
  ];
}
