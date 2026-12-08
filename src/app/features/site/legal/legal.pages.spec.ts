import { Type } from '@angular/core';
import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import { CampoLegalComponent } from './campo-legal.component';
import { dataPorExtenso, DADOS_LEGAIS, linkEmailPrivacidade } from './dados-legais';
import { PrivacidadePage } from './privacidade.page';
import { TermosPage } from './termos.page';

describe('PrivacidadePage', () => {
  it('tem título, data da versão e as seções que o Google e a LGPD pedem', async () => {
    await render(PrivacidadePage, { providers: [provideRouter([])] });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Política de privacidade' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Última atualização: ${dataPorExtenso(DADOS_LEGAIS.atualizadoEm)}`),
    ).toBeInTheDocument();
    for (const secao of [
      /Quem é o responsável/,
      /Dados de saúde/,
      /Dados recebidos do Google/,
      /Por quanto tempo guardamos/,
      /Seus direitos/,
    ]) {
      expect(screen.getByRole('heading', { level: 2, name: secao })).toBeInTheDocument();
    }
    expect(
      screen.getByRole('link', { name: /Política de Dados do Usuário dos Serviços de API/ }),
    ).toHaveAttribute('href', 'https://developers.google.com/terms/api-services-user-data-policy');
    expect(screen.getByRole('link', { name: 'Termos de uso' })).toHaveAttribute('href', '/termos');
  });
});

describe('TermosPage', () => {
  it('tem título, aviso de saúde e link para a política', async () => {
    await render(TermosPage, { providers: [provideRouter([])] });
    expect(screen.getByRole('heading', { level: 1, name: 'Termos de uso' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /Saúde e segurança/ }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Política de privacidade' })[0]).toHaveAttribute(
      'href',
      '/privacidade',
    );
  });
});

describe('páginas legais', () => {
  it.each([
    ['privacidade', PrivacidadePage],
    ['termos', TermosPage],
  ] as [string, Type<unknown>][])(
    'só citam nome de pessoa como controlador dos dados (regra do CREF): %s',
    async (_nome, pagina) => {
      const { container } = await render(pagina, { providers: [provideRouter([])] });
      // O nome do controlador é exigência da LGPD; fora dele, nenhum treinador por nome.
      const texto = (container.textContent ?? '').replaceAll(DADOS_LEGAIS.controlador ?? '', '');
      expect(texto).not.toMatch(/Miguel|Guilherme|Pita|Gortz/i);
    },
  );
});

describe('CampoLegalComponent', () => {
  it('mostra o valor ou "a definir" destacado', async () => {
    const { rerender } = await render(CampoLegalComponent, { inputs: { valor: null } });
    expect(screen.getByText('a definir').tagName).toBe('MARK');
    await rerender({ inputs: { valor: 'Ludus Actius Ltda.' } });
    expect(screen.getByText('Ludus Actius Ltda.')).toBeInTheDocument();
    expect(screen.queryByText('a definir')).not.toBeInTheDocument();
  });
});

describe('dados legais', () => {
  it('escreve a data por extenso sem deslocar o dia pelo fuso', () => {
    expect(dataPorExtenso('2026-12-07')).toBe('7 de dezembro de 2026');
    expect(dataPorExtenso('2027-01-01')).toBe('1 de janeiro de 2027');
  });

  it('só gera mailto para e-mail válido', () => {
    expect(linkEmailPrivacidade(' contato@ludusactius.com.br ')).toBe(
      'mailto:contato@ludusactius.com.br',
    );
    expect(linkEmailPrivacidade('sem-arroba')).toBeNull();
    expect(linkEmailPrivacidade(null)).toBeNull();
  });
});
