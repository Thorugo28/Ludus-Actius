import { expect, test } from '@playwright/test';

/** Etapa 2: fluxo principal do aluno com dados de mock (roadmap, critério de pronto). */
test.describe('área do aluno', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      // Sessão falsa de aluno e mock zerado a cada teste.
      if (!sessionStorage.getItem('e2e-iniciado')) {
        localStorage.clear();
        sessionStorage.setItem('e2e-iniciado', '1');
      }
      localStorage.setItem('la.auth.mock', 'aluno');
    });
  });

  test('abre a semana, registra séries e envia o feedback do dia', async ({ page }) => {
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: 'Semana 3 de 5' })).toBeVisible();

    await page
      .getByRole('list', { name: 'Dias de treino da semana' })
      .getByRole('link', { name: /Dia 3/ })
      .click();
    await expect(page).toHaveURL(/\/app\/treino\/dia-3$/);
    await expect(page.getByRole('heading', { name: 'Dia 3', exact: true })).toBeVisible();

    // Um toque registra o que foi prescrito.
    await page.getByRole('button', { name: 'Série 1 de Supino reto feita' }).click();
    await expect(page.getByRole('textbox', { name: 'Peso da série 1 de Supino reto' })).toHaveValue(
      '105',
    );

    // Ajusta peso (com vírgula) e reps da série 2.
    await page.getByRole('textbox', { name: 'Peso da série 2 de Supino reto' }).fill('102,5');
    await page.getByRole('textbox', { name: 'Repetições da série 2 de Supino reto' }).fill('3');
    await page.getByRole('button', { name: 'Série 2 de Supino reto feita' }).click();

    // Série extra no exercício de 8 séries.
    const pausado = page.getByRole('group', { name: 'Séries de Agachamento pausado' });
    await expect(pausado.getByRole('button', { name: /feita/ })).toHaveCount(8);
    await page.getByRole('button', { name: 'Adicionar série' }).first().click();
    await expect(pausado.getByRole('button', { name: /feita/ })).toHaveCount(9);

    await expect(page.getByText('Tudo salvo')).toBeVisible();

    // Feedback.
    await page.getByRole('button', { name: 'Feedback do dia' }).click();
    const satisfacao = page.getByRole('group', { name: 'Satisfação geral com o treino' });
    await satisfacao.getByRole('radio', { name: '4' }).check();
    await page
      .getByRole('group', { name: 'Grau de dificuldade' })
      .getByRole('radio', { name: '3' })
      .check();
    await page
      .getByRole('group', { name: 'Sentiu incômodo ou mal-estar?' })
      .getByRole('radio', { name: 'Não' })
      .check();
    await page.getByRole('textbox', { name: 'Comentário para o treinador' }).fill('Tudo certo.');
    await page.getByRole('button', { name: 'Enviar feedback' }).click();
    await expect(page.getByText(/Enviado em/)).toBeVisible();

    // O registro sobrevive a recarregar a página.
    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Peso da série 2 de Supino reto' })).toHaveValue(
      '102,5',
    );

    // A semana mostra o dia concluído.
    await page
      .getByRole('navigation', { name: 'Navegação do aluno' })
      .getByRole('link', { name: 'Início' })
      .click();
    await expect(
      page
        .getByRole('list', { name: 'Dias de treino da semana' })
        .getByRole('link', { name: /Dia 3/ }),
    ).toContainText('Feedback enviado');
  });

  test('sem internet guarda o registro e reenvia quando a conexão volta', async ({
    page,
    context,
  }) => {
    await page.goto('/app/treino/dia-4');
    await expect(page.getByRole('heading', { name: 'Dia 4', exact: true })).toBeVisible();
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Série 1 de Terra romeno feita' }).click();
    await expect(page.getByText('1 alteração não enviada')).toBeVisible();

    await context.setOffline(false);
    await expect(page.getByText('Tudo salvo')).toBeVisible();
  });

  test('Informações mostra a escala de RPE e a tabela de intensidade', async ({ page }) => {
    await page.goto('/app/informacoes');
    await expect(page.getByRole('heading', { name: 'Escala de RPE' })).toBeVisible();
    await expect(
      page.getByRole('table', { name: 'Carga em kg por percentual do E1RM' }),
    ).toBeVisible();
  });
});
