import {
  canaisDeContato,
  CONTATO_SITE,
  linkEmail,
  linkWhatsapp,
  usuarioInstagram,
} from './contato-site';

describe('contatos do site', () => {
  it('monta o link do WhatsApp com DDI 55 e a mensagem', () => {
    expect(linkWhatsapp('(11) 95555-0123', 'Oi!')).toBe('https://wa.me/5511955550123?text=Oi!');
    expect(linkWhatsapp('+55 11 95555-0123', 'Oi')).toBe('https://wa.me/5511955550123?text=Oi');
    expect(linkWhatsapp('1234')).toBeNull();
  });

  it('aceita usuário do Instagram com ou sem @', () => {
    expect(usuarioInstagram('@ludus.actius')).toBe('ludus.actius');
    expect(usuarioInstagram('ludusactius')).toBe('ludusactius');
    expect(usuarioInstagram('não vale')).toBeNull();
  });

  it('valida o e-mail', () => {
    expect(linkEmail(' contato@ludus.com.br ')).toBe('mailto:contato@ludus.com.br');
    expect(linkEmail('contato')).toBeNull();
  });

  it('canal vazio ou inválido fica sem link (Em breve)', () => {
    const canais = canaisDeContato({ whatsapp: null, instagram: 'x y', email: '' });
    expect(canais.map((c) => c.id)).toEqual(['whatsapp', 'instagram', 'email']);
    expect(canais.every((c) => c.href === null && c.valor === null)).toBe(true);
  });

  it('canais preenchidos viram links', () => {
    const [whatsapp, instagram, email] = canaisDeContato({
      whatsapp: '(11) 95555-0123',
      instagram: 'ludusactius',
      email: 'contato@ludus.com.br',
    });
    expect(whatsapp).toMatchObject({ valor: '(11) 95555-0123', externo: true });
    expect(whatsapp.href).toMatch(/^https:\/\/wa\.me\/5511955550123\?text=/);
    expect(instagram).toMatchObject({
      valor: '@ludusactius',
      href: 'https://www.instagram.com/ludusactius/',
    });
    expect(email).toMatchObject({ href: 'mailto:contato@ludus.com.br', externo: false });
  });

  it('a configuração atual gera três canais', () => {
    expect(canaisDeContato(CONTATO_SITE)).toHaveLength(3);
  });
});
