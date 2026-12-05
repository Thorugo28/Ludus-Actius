import { marcaFx, registroFx } from '@testing/factories/evolucao.factory';
import { e1rmAtual, pontosDoTreinador, pontosEstimados, resumoEvolucao } from './evolucao';

describe('evolução', () => {
  it('pontos do treinador: um por dia, manual vence cabeçalho; ignora calculado e outro levantamento', () => {
    const pontos = pontosDoTreinador(
      [
        marcaFx({ data: '2026-11-08', e1rmKg: 185, origem: 'cabecalho' }),
        marcaFx({ data: '2026-11-08', e1rmKg: 182.5, origem: 'manual' }),
        marcaFx({ data: '2026-11-01', e1rmKg: 180 }),
        marcaFx({ data: '2026-11-02', e1rmKg: 999, origem: 'calculado' }),
        marcaFx({ data: '2026-11-03', levantamento: 'supino', e1rmKg: 120 }),
      ],
      'agachamento',
    );
    expect(pontos.map((p) => [p.data, p.e1rmKg])).toEqual([
      ['2026-11-01', 180],
      ['2026-11-08', 182.5],
    ]);
  });

  it('pontos estimados: só do levantamento base, com data, o maior do dia', () => {
    const pontos = pontosEstimados(
      [
        registroFx({ data: '2026-11-02', cargas: [[140, 5]] }),
        registroFx({ data: '2026-11-02', cargas: [[145, 5]], posicao: 2 }),
        registroFx({ data: '2026-11-09', cargas: [[150, 5]] }),
        registroFx({ data: null, cargas: [[200, 5]] }),
        registroFx({
          data: '2026-11-03',
          cargas: [[300, 5]],
          grupo: { chave: 'nome:x', nome: 'X', levantamentoBase: null },
        }),
      ],
      'agachamento',
    );
    expect(pontos.map((p) => [p.data, p.e1rmKg])).toEqual([
      ['2026-11-02', 178.8],
      ['2026-11-09', 185],
    ]);
    expect(pontos[0].detalhe).toBe('145 × 5 · RPE 8 · Semana 1, Dia 1');
  });

  it('E1RM atual: o do treinador vence o estimado; sem ele, o estimado', () => {
    const t = pontosDoTreinador([marcaFx({ data: '2026-11-01', e1rmKg: 180 })], 'agachamento');
    const e = pontosEstimados(
      [registroFx({ data: '2026-11-09', cargas: [[160, 5]] })],
      'agachamento',
    );
    expect(e1rmAtual(t, e)).toMatchObject({ e1rmKg: 180, fonte: 'treinador', origem: 'cabecalho' });
    expect(e1rmAtual([], e)).toMatchObject({ e1rmKg: 197.3, fonte: 'estimado' });
    expect(e1rmAtual([], [])).toBeNull();
  });

  it('resumo em texto', () => {
    const t = pontosDoTreinador(
      [
        marcaFx({ data: '2026-10-01', e1rmKg: 175 }),
        marcaFx({ data: '2026-11-08', e1rmKg: 182.5, origem: 'manual' }),
      ],
      'agachamento',
    );
    const e = pontosEstimados(
      [registroFx({ data: '2026-11-09', cargas: [[140, 5]] })],
      'agachamento',
    );
    const linhas = resumoEvolucao('agachamento', t, e);
    expect(linhas[0]).toBe(
      'E1RM atual de agachamento: 182,5 kg (informado pelo treinador em 08/11/2026).',
    );
    expect(linhas[1]).toBe('+7,5 kg desde 01/10/2026.');
    expect(linhas[2]).toContain('Maior estimado pelas séries: 172,6 kg em 09/11/2026');
    expect(linhas[2]).toContain('Referência pela tabela de RPE (RTS).');

    expect(resumoEvolucao('supino', [], [])).toEqual([
      'Ainda não há E1RM de supino neste período.',
    ]);
    expect(resumoEvolucao('agachamento', [], e)[0]).toBe(
      'O treinador ainda não informou o E1RM de agachamento neste período.',
    );
    const queda = pontosDoTreinador(
      [marcaFx({ data: '2026-10-01', e1rmKg: 180 }), marcaFx({ data: '2026-11-01', e1rmKg: 175 })],
      'agachamento',
    );
    expect(resumoEvolucao('agachamento', queda, [])[0]).toContain('(da planilha em 01/11/2026)');
    expect(resumoEvolucao('agachamento', queda, [])[1]).toBe('−5 kg desde 01/10/2026.');
  });
});
