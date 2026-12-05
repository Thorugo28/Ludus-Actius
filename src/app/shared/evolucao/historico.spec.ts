import { grupoAgachamentoFx, registroFx } from '@testing/factories/evolucao.factory';
import {
  compararRecentePrimeiro,
  e1rmDoRegistro,
  filtrarPorPeriodo,
  inicioDoPeriodo,
  melhorSerie,
  resumirExercicio,
  resumirGrupos,
  textoSerie,
} from './historico';

const HOJE = new Date(2026, 11, 4); // 04/12/2026
const barraAlta = {
  chave: 'nome:agachamento barra alta',
  nome: 'Agachamento barra alta',
  levantamentoBase: null,
};

describe('histórico', () => {
  it('início de cada período', () => {
    expect(inicioDoPeriodo('4s', HOJE)).toBe('2026-11-06');
    expect(inicioDoPeriodo('3m', HOJE)).toBe('2026-09-04');
    expect(inicioDoPeriodo('6m', HOJE)).toBe('2026-06-04');
    expect(inicioDoPeriodo('1a', HOJE)).toBe('2025-12-04');
    expect(inicioDoPeriodo('tudo', HOJE)).toBeNull();
  });

  it('filtra pelo período; sem data só entra em "Tudo"', () => {
    const itens = [{ data: '2026-12-01' }, { data: '2026-08-01' }, { data: null }];
    expect(filtrarPorPeriodo(itens, '4s', HOJE)).toEqual([{ data: '2026-12-01' }]);
    expect(filtrarPorPeriodo(itens, 'tudo', HOJE)).toHaveLength(3);
  });

  it('ordena do mais recente; sem data no fim, depois semana/dia/posição', () => {
    const a = registroFx({ data: '2026-11-01' });
    const b = registroFx({ data: '2026-11-08' });
    const c = registroFx({ data: null, semanaNumero: 2 });
    const d = registroFx({ data: null, semanaNumero: 3 });
    expect([a, c, b, d].sort(compararRecentePrimeiro)).toEqual([b, a, d, c]);
  });

  it('agrupa por exercício (catálogo ou nome) e conta as vezes', () => {
    const grupos = resumirGrupos([
      registroFx({ data: '2026-11-01', nomeOriginal: 'Agachamento.' }),
      registroFx({ data: '2026-11-08', nomeOriginal: 'Agachamento' }),
      registroFx({ data: '2026-11-03', grupo: barraAlta, nomeOriginal: 'Agachamento barra alta' }),
    ]);
    expect(grupos.map((g) => [g.grupo.nome, g.sessoes, g.ultimaData])).toEqual([
      ['Agachamento', 2, '2026-11-08'],
      ['Agachamento barra alta', 1, '2026-11-03'],
    ]);
    expect(grupos[0].nomes).toEqual(['Agachamento', 'Agachamento.']);
  });

  it('melhor série: maior carga, depois mais reps; ignora as sem kg', () => {
    const r = registroFx({
      cargas: [
        [140, 5],
        [145, 3],
        [145, 4],
        [null, 8],
      ],
    });
    expect(melhorSerie(r.series)?.numero).toBe(3);
    expect(melhorSerie([])).toBeNull();
  });

  it('E1RM do registro usa o RPE prescrito e a melhor série estimada', () => {
    const r = registroFx({
      cargas: [
        [140, 5],
        [150, 2],
      ],
    });
    // RPE 8: 140×5 → 81,1% = 172,6; 150×2 → 89,2% = 168,2
    expect(e1rmDoRegistro(r)).toMatchObject({ e1rmKg: 172.6, rpe: 8 });
    expect(
      e1rmDoRegistro({ ...r, prescricao: { ...r.prescricao, rpeMin: null, rpeMax: null } }),
    ).toBeNull();
  });

  it('texto da série', () => {
    expect(textoSerie({ cargaKg: 142.5, cargaTexto: null, reps: 5 })).toBe('142,5 × 5');
    expect(textoSerie({ cargaKg: null, cargaTexto: 'PC', reps: 10 })).toBe('PC × 10');
    expect(textoSerie({ cargaKg: null, cargaTexto: null, reps: null })).toBe('— × —');
  });

  it('resumo do exercício', () => {
    const regs = [
      registroFx({ data: '2026-11-08', cargas: [[150, 3]] }),
      registroFx({ data: '2026-11-01', cargas: [[150, 4]] }),
    ];
    const r = resumirExercicio(regs);
    expect(r.sessoes).toBe(2);
    expect(r.ultima).toBe('2026-11-08');
    expect(r.melhor).toMatchObject({ data: '2026-11-01', serie: { cargaKg: 150, reps: 4 } });
    expect(resumirExercicio([])).toEqual({ sessoes: 0, melhor: null, ultima: null });
    expect(grupoAgachamentoFx.levantamentoBase).toBe('agachamento');
  });
});
