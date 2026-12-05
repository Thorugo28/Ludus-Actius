import { Workbook } from 'exceljs';
import { escreverXlsx } from '../escrever-xlsx';
import { lerXlsx } from '../ler-xlsx';
import { PlanilhaBruta } from '../planilha.types';
import { MARCADOR_SERIES_EXTRAS, semSeriesExtras } from './assinatura-v2';
import {
  DiaExportacao,
  ExercicioExportacao,
  LivroExportacao,
  PlanilhaExportacao,
} from './exportacao.types';
import {
  NOME_ABA_COMPETICAO,
  NOME_ABA_INFORMACOES,
  comentarioComExtras,
  exportarPlanilhaV2,
  nomeArquivoExportacao,
  rpe,
} from './exportador-v2';
import { importarPlanilhaV2 } from './importador-v2';

function ex(p: Partial<ExercicioExportacao> = {}): ExercicioExportacao {
  return {
    nome: 'Agachamento',
    seriesQtd: 5,
    seriesTexto: null,
    repsMin: 3,
    repsMax: 3,
    repsTexto: null,
    cargaKg: 150,
    cargaTexto: null,
    rpeMin: 7,
    rpeMax: 7,
    equipamento: null,
    videoUrl: null,
    intervaloTexto: null,
    series: [],
    ...p,
  };
}

function planilha(p: Partial<PlanilhaExportacao> = {}): PlanilhaExportacao {
  const dia1: DiaExportacao = {
    numero: 1,
    descanso: false,
    comentario: 'Desce controlado.',
    feedback: { satisfacao: 4, dificuldade: 3, incomodo: false, ritmoOk: true, texto: 'Boa.' },
    exercicios: [
      ex({
        equipamento: 'Cinto',
        intervaloTexto: '3 min',
        series: [
          { numero: 1, cargaKg: 150, cargaTexto: null, reps: 3 },
          { numero: 2, cargaKg: 152.5, cargaTexto: null, reps: 3 },
        ],
      }),
      ex({
        nome: 'Supino Comp TNG',
        seriesQtd: 4,
        repsMin: 6,
        repsMax: 10,
        repsTexto: '6 a 10',
        cargaKg: null,
        rpeMin: 6,
        rpeMax: 7,
      }),
      ex({
        nome: 'Flexão Nórdica',
        seriesQtd: 4,
        seriesTexto: '4x8',
        repsMin: 8,
        repsMax: 8,
        cargaKg: null,
        cargaTexto: 'PC',
        rpeMin: null,
        rpeMax: null,
        series: [{ numero: 1, cargaKg: null, cargaTexto: 'PC', reps: 8 }],
      }),
      ex({
        nome: 'Cardio',
        seriesQtd: null,
        repsMin: null,
        repsMax: null,
        cargaKg: null,
        rpeMin: null,
        rpeMax: null,
      }),
    ],
  };
  const dia3: DiaExportacao = {
    numero: 3,
    descanso: false,
    comentario: null,
    feedback: null,
    exercicios: [
      ex({
        nome: 'Agachamento pausado',
        seriesQtd: 8,
        cargaKg: null,
        rpeMin: 7.5,
        rpeMax: 8,
        series: Array.from({ length: 7 }, (_, i) => ({
          numero: i + 1,
          cargaKg: 140,
          cargaTexto: null,
          reps: 2,
        })),
      }),
    ],
  };
  return {
    treinador: 'Treinador Fictício',
    aluno: { nome: 'Aluno Demo', categoria: '83kg' },
    e1rm: { agachamento: { cargaKg: 205, reps: 1 }, supino: { cargaKg: 157.5, reps: 1 } },
    objetivosCiclo: 'Total de 500 kg',
    recomendacoes: '1- Respeite o RPE.\n2- Registre tudo.',
    semanas: [
      {
        numero: 2,
        dataInicio: '2026-11-23',
        periodo: '23/11 a 29/11',
        dias: [
          dia1,
          { numero: 2, descanso: true, comentario: null, exercicios: [], feedback: null },
          dia3,
        ],
      },
      { numero: 1, dataInicio: null, periodo: null, dias: [] },
    ],
    ...p,
  };
}

function bruta(livro: LivroExportacao): PlanilhaBruta {
  return {
    arquivo: 'exportada.xlsx',
    abas: livro.abas.map((a) => ({ nome: a.nome, celulas: a.celulas })),
  };
}

describe('exportador v2', () => {
  it('uma aba por semana (em ordem) + as duas de referência', () => {
    const livro = exportarPlanilhaV2(planilha());
    expect(livro.abas.map((a) => a.nome)).toEqual([
      'Planilha 1',
      'Planilha 2',
      NOME_ABA_INFORMACOES,
      NOME_ABA_COMPETICAO,
    ]);
    expect(livro.avisos).toEqual([]);
  });

  it('reimportar a planilha exportada devolve os mesmos dados', () => {
    const lida = importarPlanilhaV2(bruta(exportarPlanilhaV2(planilha())));
    expect(lida.semanas.map((s) => s.numero)).toEqual([1, 2]);
    expect(lida.recomendacoes).toBe('1- Respeite o RPE.\n2- Registre tudo.');

    const s2 = lida.semanas[1];
    expect(s2.cabecalho).toMatchObject({
      nomeAluno: 'Aluno Demo',
      categoria: '83kg',
      data: '2026-11-23',
      periodo: '23/11 a 29/11',
      objetivosCiclo: 'Total de 500 kg',
    });
    expect(s2.cabecalho.e1rm.agachamento).toMatchObject({ cargaKg: 205, reps: 1 });
    expect(s2.cabecalho.e1rm.supino).toMatchObject({ cargaKg: 157.5, reps: 1 });
    expect(s2.dias.map((d) => [d.numero, d.descanso])).toEqual([
      [1, false],
      [2, true],
      [3, false],
      [4, true],
      [5, true],
      [6, true],
      [7, true],
    ]);

    const d1 = s2.dias[0];
    expect(d1.comentarioTreinador).toBe('Desce controlado.');
    expect(d1.feedback).toEqual({
      satisfacao: 4,
      dificuldade: 3,
      incomodo: false,
      ritmoOk: true,
      texto: 'Boa.',
    });
    const [agach, supino, nordica, cardio] = d1.exercicios;
    expect(agach).toMatchObject({
      nome: 'Agachamento',
      seriesQtd: 5,
      repsMin: 3,
      repsMax: 3,
      cargaKg: 150,
      rpeMin: 7,
      rpeMax: 7,
      equipamento: 'Cinto',
      intervaloTexto: '3 min',
    });
    expect(agach.series).toEqual([
      { numero: 1, cargaKg: 150, cargaTexto: null, reps: 3 },
      { numero: 2, cargaKg: 152.5, cargaTexto: null, reps: 3 },
    ]);
    expect(supino).toMatchObject({
      repsMin: 6,
      repsMax: 10,
      repsTexto: '6 a 10',
      rpeMin: 6,
      rpeMax: 7,
    });
    expect(nordica).toMatchObject({
      seriesQtd: 4,
      seriesTexto: '4x8',
      repsMin: 8,
      cargaTexto: 'PC',
    });
    expect(nordica.series).toEqual([{ numero: 1, cargaKg: null, cargaTexto: 'PC', reps: 8 }]);
    expect(cardio).toMatchObject({ nome: 'Cardio', seriesQtd: null, cargaKg: null, rpeMin: null });

    // 6ª série em diante: comentário do dia, ignorado de volta na importação.
    const d3 = s2.dias[2];
    expect(d3.exercicios[0].series.map((s) => s.numero)).toEqual([1, 2, 3, 4, 5]);
    expect(d3.exercicios[0]).toMatchObject({ rpeMin: 7.5, rpeMax: 8 });
    expect(d3.comentarioTreinador).toBeNull();
    expect(lida.avisos.filter((a) => a.nivel === 'aviso')).toEqual([]);
  });

  it('faixa de RPE vai como texto em célula de formato texto', () => {
    const aba = exportarPlanilhaV2(planilha()).abas[1];
    const linhaSupino = Object.entries(aba.celulas).find(([, v]) => v === 'Supino Comp TNG')![0];
    const q = `Q${linhaSupino.slice(1)}`;
    expect(aba.celulas[q]).toBe('6-7');
    expect(aba.comoTexto).toContain(q);
    expect(rpe(7.5, 8)).toBe('7,5-8');
    expect(rpe(8, 8)).toBe(8);
    expect(rpe(null, null)).toBeNull();
  });

  it('séries extras vão para o comentário, depois do marcador', () => {
    const dia = planilha().semanas[0].dias[2];
    const texto = comentarioComExtras({ ...dia, comentario: 'Foco na pausa' })!;
    expect(texto).toBe(
      `Foco na pausa\n\n${MARCADOR_SERIES_EXTRAS}\nAgachamento pausado: S6 140 kg × 2; S7 140 kg × 2`,
    );
    expect(semSeriesExtras(texto)).toBe('Foco na pausa');
    expect(semSeriesExtras(comentarioComExtras(dia))).toBeNull();
    expect(semSeriesExtras('Sem extras')).toBe('Sem extras');
    expect(
      comentarioComExtras({
        ...dia,
        comentario: null,
        exercicios: [
          ex({ series: [{ numero: 6, cargaKg: null, cargaTexto: null, reps: null }] }),
          ex({ nome: 'X', series: [{ numero: 6, cargaKg: null, cargaTexto: 'PC', reps: null }] }),
        ],
      }),
    ).toBe(`${MARCADOR_SERIES_EXTRAS}\nX: S6 PC × ?`);
  });

  it('dia vazio ganha 4 linhas em branco; Dia 8 em diante fica de fora com aviso', () => {
    const livro = exportarPlanilhaV2(
      planilha({
        semanas: [
          {
            numero: 3,
            dataInicio: null,
            periodo: null,
            dias: [
              { numero: 8, descanso: false, comentario: null, exercicios: [ex()], feedback: null },
            ],
          },
        ],
      }),
    );
    expect(livro.avisos).toEqual([
      'Semana 3: o Dia 8 não cabe na planilha (vai até Domingo = Dia 7) e ficou de fora.',
    ]);
    const aba = livro.abas[0];
    // Segunda em 15, 4 linhas (18-21), feedback em 22, Terça em 24 (igual ao modelo em branco).
    expect(aba.celulas['B15']).toBe('Segunda');
    expect(aba.celulas['B22']).toMatch(/^Satisfação geral/);
    expect(aba.celulas['B24']).toBe('Terça');
    expect(aba.listas.find((l) => l.opcoes.includes('Sim'))?.celulas).toContain('N22');
    expect(importarPlanilhaV2(bruta(livro)).semanas[0].temConteudo).toBe(false);
  });

  it('tabela de % usa o E1RM (passo de 2,5 kg)', () => {
    const info = exportarPlanilhaV2(planilha()).abas[2];
    expect(info.celulas['H3']).toBe(205);
    expect(info.celulas['H7']).toBe(185); // 90% de 205 = 184,5 → 185
    expect(info.celulas['N3']).toBeUndefined(); // sem E1RM de terra
    expect(info.celulas['B18']).toBe('1- Respeite o RPE.\n2- Registre tudo.');
  });

  it('sem semana escolhida é erro', () => {
    expect(() => exportarPlanilhaV2(planilha({ semanas: [] }))).toThrow(/pelo menos uma semana/);
  });

  it('nome do arquivo', () => {
    expect(nomeArquivoExportacao('João da Silva', [3, 1, 2])).toBe(
      'joao-da-silva_semanas-1-3.xlsx',
    );
    expect(nomeArquivoExportacao('Ana', [4])).toBe('ana_semana-4.xlsx');
    expect(nomeArquivoExportacao('***', [1, 2])).toBe('aluno_semanas-1-2.xlsx');
  });

  it('o .xlsx gerado pelo ExcelJS é lido de volta pelo importador', async () => {
    const livro = exportarPlanilhaV2(planilha());
    const bytes = await escreverXlsx(livro);
    const lida = importarPlanilhaV2(await lerXlsx(bytes, 'exportada.xlsx'));
    expect(lida.semanas.map((s) => s.numero)).toEqual([1, 2]);
    const s2 = lida.semanas[1];
    expect(s2.cabecalho.data).toBe('2026-11-23');
    expect(s2.dias[0].exercicios.map((e) => e.nome)).toEqual([
      'Agachamento',
      'Supino Comp TNG',
      'Flexão Nórdica',
      'Cardio',
    ]);
    expect(s2.dias[0].exercicios[1]).toMatchObject({ rpeMin: 6, rpeMax: 7 });
    expect(s2.dias[0].feedback?.incomodo).toBe(false);
    expect(lida.recomendacoes).toBe('1- Respeite o RPE.\n2- Registre tudo.');
  });

  it('com a planilha modelo: estilos, logo e abas de referência do Miguel', async () => {
    // Lido do disco (o teste roda no Node); o especificador montado evita os tipos do Node.
    const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as {
      readFileSync(caminho: string): Uint8Array;
    };
    const modelo = fs.readFileSync('public/modelos/planilha-v2-modelo.xlsx');
    const livro = exportarPlanilhaV2(planilha());
    const bytes = await escreverXlsx(livro, new Uint8Array(modelo).buffer);

    const lida = importarPlanilhaV2(await lerXlsx(bytes, 'exportada.xlsx'));
    expect(lida.semanas.map((s) => s.numero)).toEqual([1, 2]);
    expect(lida.semanas[1].dias[0].exercicios[1]).toMatchObject({ rpeMin: 6, rpeMax: 7 });
    expect(lida.recomendacoes).toBe('1- Respeite o RPE.\n2- Registre tudo.');

    const wb = new Workbook();
    await wb.xlsx.load(bytes);
    expect(wb.worksheets.map((w) => w.name)).toEqual([
      'Planilha 1',
      'Planilha 2',
      'Informaçoes Relevantes',
      'Planos de Competição',
    ]);
    const sem = wb.getWorksheet('Planilha 2')!;
    expect(sem.getImages()).toHaveLength(1);
    expect(sem.getCell('A1').fill).toMatchObject({ fgColor: { argb: 'FF434343' } });
    expect(sem.getCell('A1').value).toBeNull(); // a logo ocupa o lugar do texto
    expect(sem.getCell('B18').font?.name).toBe('Arial'); // Droid Sans do modelo vira Arial
    expect(sem.getCell('B18').alignment?.horizontal).toBe('center');
    expect(sem.getCell('E3').value).toBe('Treinador Fictício');
    expect(sem.getCell('E4').value).toBeNull();
    expect(sem.getColumn('B').width).toBeCloseTo(30.25, 1);

    const info = wb.getWorksheet('Informaçoes Relevantes')!;
    expect(info.getCell('F3').value).toBe('Treinador Fictício');
    expect(info.getCell('F4').value).toBeNull();
    expect(info.getCell('Y2').value).toBe('Macrociclo (8 Semanas)');
    expect(info.getImages()).toHaveLength(2);
    // Tabela de intensidade do Miguel na área mesclada Q2:W28.
    expect(info.getImages().some((i) => Math.floor(i.range.tl.col) === 16)).toBe(true);
    const comp = wb.getWorksheet('Planos de Competição')!;
    expect(typeof comp.getCell('E9').value).toBe('number');
    expect(comp.getCell('N27').formula).toContain('E9');

    const tudo = JSON.stringify(wb.worksheets.map((w) => w.getSheetValues()));
    expect(tudo).not.toContain('Gortz');
  });
});
