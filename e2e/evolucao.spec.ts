import { expect, Page, test } from '@playwright/test';

const CHAVE_SESSAO_MOCK = 'la.auth.mock';

async function entrarComo(page: Page, papel: 'aluno' | 'treinador'): Promise<void> {
  await page.addInitScript(([chave, valor]) => window.localStorage.setItem(chave, valor), [
    CHAVE_SESSAO_MOCK,
    papel,
  ] as const);
}

test.describe('etapa 6: histórico e evolução', () => {
  test('aluno vê o histórico de um exercício e a evolução com gráfico', async ({ page }) => {
    await entrarComo(page, 'aluno');
    await page.goto('/app/historico');
    await page.getByRole('button', { name: /^Agachamento barra alta/ }).click();
    await expect(page).toHaveURL(/exercicio=nome(%3A|:)agachamento/);
    await expect(page.getByRole('heading', { name: 'Agachamento barra alta' })).toBeVisible();

    await page.goto('/app/evolucao?levantamento=supino');
    await expect(page.getByText(/E1RM atual de supino/)).toBeVisible();
    await expect(page.locator('la-evolucao-chart canvas')).toBeVisible();
  });

  test('treinador informa o E1RM de cabeça e junta nomes no catálogo', async ({ page }) => {
    await entrarComo(page, 'treinador');
    await page.goto('/painel/alunos/aluno-demo/evolucao?levantamento=terra');
    await page.getByLabel('E1RM (kg)').fill('231');
    await page.getByRole('button', { name: 'Salvar E1RM' }).click();
    await expect(page.getByText(/E1RM atual de terra: 231 kg/)).toBeVisible();

    await page.goto('/painel/exercicios?busca=supino%20comp');
    const item = page
      .getByRole('listitem')
      .filter({ has: page.getByRole('heading', { name: 'Supino Comp com Pausa' }) });
    await item.getByRole('button', { name: /Juntar com/ }).click();
    await page.getByLabel('Juntar com').selectOption('supino comp pausado');
    await page.getByRole('button', { name: 'Juntar', exact: true }).click();
    await expect(
      page.getByRole('list', { name: 'Nomes que contam como este exercício' }),
    ).toBeVisible();
  });
});
