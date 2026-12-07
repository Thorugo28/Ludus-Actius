import { expect, Page, test } from '@playwright/test';

const CHAVE_SESSAO_MOCK = 'la.auth.mock';

async function entrarComo(page: Page, papel: 'aluno' | 'treinador'): Promise<void> {
  await page.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    CHAVE_SESSAO_MOCK,
    papel,
  ] as const);
}

test.describe('site público', () => {
  test('mostra o cabeçalho, o hero e o rodapé com a versão', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Consultoria online de treinamento desportivo',
    );
    await expect(page.locator('footer')).toContainText(/v\d+\.\d+\.\d+/);
  });

  test('home de página única: seções e links do cabeçalho', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Como funciona' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Conheça-nos' })).toHaveCount(0);
    // No celular os links do cabeçalho ficam escondidos: confere pelo DOM.
    await expect(page.locator('nav[aria-label="Site"] a')).toHaveCount(1);
    await expect(page.locator('nav[aria-label="Site"] a')).toContainText('Faça parte');
    await expect(page.locator('body')).not.toContainText(/Miguel|Guilherme/);

    await page.getByRole('link', { name: 'Quero fazer parte' }).click();
    await expect(page).toHaveURL(/\/#contato$/);
    await expect(page.getByRole('heading', { name: 'Faça parte do Ludus!' })).toBeInViewport();
  });

  test('rodapé abre a política de privacidade e os termos, no topo da página', async ({ page }) => {
    await page.goto('/');
    await page.locator('footer').getByRole('link', { name: 'Política de privacidade' }).click();
    await expect(page).toHaveURL(/\/privacidade$/);
    await expect(page).toHaveTitle(/Política de privacidade/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Política de privacidade' }),
    ).toBeInViewport();

    await page.locator('footer').getByRole('link', { name: 'Termos de uso' }).click();
    await expect(page).toHaveURL(/\/termos$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Termos de uso' })).toBeInViewport();
    await expect(page.locator('body')).not.toContainText(/Miguel|Guilherme/);
  });

  test('endereços antigos: /contato leva à seção e /sobre à home', async ({ page }) => {
    await page.goto('/contato');
    await expect(page).toHaveURL(/\/#contato$/);
    await expect(page.getByRole('heading', { name: 'Faça parte do Ludus!' })).toBeInViewport();
    await page.goto('/sobre');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  });

  test('rota inexistente mostra a página de não encontrado', async ({ page }) => {
    await page.goto('/nao-existe');
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
  });
});

test.describe('login de demonstração', () => {
  test('área do aluno sem sessão manda para o login e volta para a tela pedida', async ({
    page,
  }) => {
    await page.goto('/app/historico');
    await expect(page).toHaveURL(/\/entrar\?volta=%2Fapp%2Fhistorico/);
    await page.getByRole('button', { name: 'Sou aluno' }).click();
    await expect(page).toHaveURL(/\/app\/historico$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Histórico');
  });

  test('treinador entra e cai na lista de alunos', async ({ page }) => {
    await page.goto('/entrar');
    await page.getByRole('button', { name: 'Sou treinador' }).click();
    await expect(page).toHaveURL(/\/painel\/alunos$/);
  });
});

test.describe('app do aluno', () => {
  test.beforeEach(async ({ page }) => entrarComo(page, 'aluno'));

  test('navega pelas abas com a barra de navegação', async ({ page }) => {
    await page.goto('/app');
    const nav = page.getByRole('navigation', { name: 'Navegação do aluno' });
    for (const [aba, titulo] of [
      ['Histórico', 'Histórico'],
      ['Evolução', 'Evolução'],
      ['Informações', 'Informações'],
      ['Início', 'Início'],
    ] as const) {
      await nav.getByRole('link', { name: aba }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(titulo);
      await expect(nav.getByRole('link', { name: aba })).toHaveAttribute('aria-current', 'page');
    }
  });

  test('treino do dia abre pela URL', async ({ page }) => {
    await page.goto('/app/treino/dia-1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Treino do dia');
  });

  test('aluno não entra no painel', async ({ page }) => {
    await page.goto('/painel/alunos');
    await expect(page).toHaveURL(/\/app$/);
  });

  test('sair volta para o site', async ({ page }) => {
    await page.goto('/app');
    await page.getByRole('button', { name: /Conta de/ }).click();
    await page.getByRole('menuitem', { name: 'Sair' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('só o conteúdo rola (contrato de rolagem)', async ({ page }) => {
    await page.goto('/app');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Início');
    const rolagem = await page.evaluate(() => ({
      documento: document.scrollingElement!.scrollHeight <= window.innerHeight,
      main: getComputedStyle(document.querySelector('main')!).overflowY,
    }));
    expect(rolagem.documento).toBe(true);
    expect(rolagem.main).toBe('auto');
  });
});

test.describe('painel do treinador', () => {
  test.beforeEach(async ({ page }) => entrarComo(page, 'treinador'));

  test('mostra breadcrumb nas telas internas', async ({ page }) => {
    await page.goto('/painel/alunos/abc/semanas/s1');
    const migalhas = page.getByRole('navigation', { name: 'Você está em' });
    await expect(migalhas.getByRole('link', { name: 'Alunos' })).toBeVisible();
    await expect(migalhas.getByRole('link', { name: 'Aluno', exact: true })).toBeVisible();
    await expect(migalhas.getByText('Semana')).toHaveAttribute('aria-current', 'page');
  });

  test('menu lateral leva para Exportar', async ({ page, isMobile }) => {
    await page.goto('/painel/alunos');
    if (isMobile) await page.getByRole('button', { name: 'Abrir menu' }).click();
    await page
      .getByRole('navigation', { name: 'Navegação do painel' })
      .getByRole('link', { name: 'Exportar' })
      .click();
    await expect(page).toHaveURL(/\/painel\/exportar$/);
    await expect(page.getByRole('heading', { name: 'Exportar planilha' })).toBeVisible();
  });

  test('lista → aluno → semana → exportar baixa o .xlsx', async ({ page }) => {
    await page.goto('/painel/alunos');
    await page.getByRole('link', { name: 'Aluno Demo' }).click();
    await expect(page).toHaveURL(/\/painel\/alunos\/aluno-demo$/);
    await expect(page.getByRole('heading', { name: 'Aluno Demo', level: 1 })).toBeVisible();
    await page
      .getByRole('link', { name: /Semana 3/ })
      .first()
      .click();
    await expect(page.getByRole('heading', { name: 'Semana 3', level: 1 })).toBeVisible();
    await page.getByRole('link', { name: 'Exportar' }).last().click();
    await expect(page).toHaveURL(/\/painel\/exportar\?aluno=aluno-demo/);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: /Baixar \.xlsx \(1 semana\)/ }).click();
    expect((await download).suggestedFilename()).toMatch(/\.xlsx$/);
  });

  test('/painel redireciona para alunos', async ({ page }) => {
    await page.goto('/painel');
    await expect(page).toHaveURL(/\/painel\/alunos$/);
  });
});
