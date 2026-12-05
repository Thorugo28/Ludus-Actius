import { expect, test } from '@playwright/test';
import { Workbook } from 'exceljs';

/** Etapa 4: o treinador importa a planilha v2 (modo demonstração, dados falsos). */

async function planilhaV2(): Promise<Buffer> {
  const livro = new Workbook();
  const aba = livro.addWorksheet('Planilha 1');
  const celulas: Record<string, string | number | Date> = {
    C2: 'Ludus Actius - Preparação física',
    U2: 'Escala de RPE',
    C7: 'Nome:',
    E7: 'Aluno Demo',
    C9: 'E1RM Agachamento:',
    E9: '205x1',
  };
  const dia = (L: number, nome: string, exercicios: (string | number | Date)[][]) => {
    celulas[`B${L}`] = nome;
    celulas[`U${L}`] = 'Comentários';
    celulas[`Z${L}`] = 'Feedback do aluno';
    const h = L + 1;
    ['Exercícios', 'Séries', 'Repetições', 'Peso'].forEach(
      (t, i) => (celulas[`${'BCDE'[i]}${h}`] = t),
    );
    ['F', 'H', 'J', 'L', 'N'].forEach((c, i) => (celulas[`${c}${h}`] = `Série ${i + 1}`));
    celulas[`P${h}`] = 'Equipamento';
    celulas[`Q${h}`] = 'RPE';
    celulas[`R${h}`] = 'Vídeo';
    celulas[`S${h}`] = 'Tempo de\nIntervalo';
    celulas[`F${h + 1}`] = 'Peso';
    celulas[`G${h + 1}`] = 'nº Reps';
    exercicios.forEach(([n, s, r, p, rpe], i) => {
      const linha = h + 2 + i;
      Object.assign(celulas, {
        [`B${linha}`]: n,
        [`C${linha}`]: s,
        [`D${linha}`]: r,
        [`E${linha}`]: p,
        [`Q${linha}`]: rpe,
      });
    });
    celulas[`B${h + 2 + exercicios.length}`] = 'Satisfação geral com seu desempenho na sessão: ->';
    return h + 4 + exercicios.length;
  };
  let L = dia(15, 'Segunda', [
    ['Agachamento', 3, 5, 150, new Date(Date.UTC(2026, 6, 6))],
    ['Flexão Nórdica', '4x8', '', 'PC', 7],
  ]);
  L = dia(L, 'Terça', [['Supino', 4, '6 a 10', '100kg', 7]]);
  dia(L, 'Domingo', [['DESCANSO', '', '', '', '']]);
  for (const [end, v] of Object.entries(celulas)) if (v !== '') aba.getCell(end).value = v;
  return Buffer.from(await livro.xlsx.writeBuffer());
}

test.describe('importar planilha', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('la.auth.mock', 'treinador'));
  });

  test('envia o .xlsx, confere a prévia e importa', async ({ page }) => {
    await page.goto('/painel/alunos');
    await page
      .getByRole('row', { name: /Aluno Demo/ })
      .getByRole('link', { name: 'Importar' })
      .click();
    await expect(page).toHaveURL(/\/painel\/alunos\/aluno-demo\/importar$/);
    await expect(page.getByRole('heading', { name: 'Importar planilha' })).toBeVisible();

    await page.getByLabel('Arquivo da planilha (.xlsx)').setInputFiles({
      name: 'Planilha de treinamento v2.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: await planilhaV2(),
    });

    const semanas = page.getByRole('table', { name: 'Semanas da planilha' });
    await expect(semanas.getByText('Nova')).toBeVisible();
    await expect(semanas.getByText('2 dias, 3 exercícios')).toBeVisible();

    await page.getByText(/aviso da leitura/).click();
    await expect(page.getByText(/lido como 6-7/)).toBeVisible();

    await page.getByText('Ver o que foi lido da semana 1').click();
    await expect(page.getByRole('cell', { name: '4x8' })).toBeVisible();

    await page.getByRole('button', { name: 'Importar 1 semana' }).click();
    await expect(page.getByRole('heading', { name: 'Planilha importada' })).toBeVisible();
    await expect(page.getByText('Publicada agora')).toBeVisible();
  });
});
