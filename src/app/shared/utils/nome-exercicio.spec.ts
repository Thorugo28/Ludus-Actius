import { normalizarNomeExercicio } from './nome-exercicio';

describe('normalizarNomeExercicio', () => {
  it('ignora maiúsculas, acentos, espaços e pontuação no fim', () => {
    expect(normalizarNomeExercicio('Agachamento.')).toBe('agachamento');
    expect(normalizarNomeExercicio('  AGACHAMENTO  ')).toBe('agachamento');
    expect(normalizarNomeExercicio('Flexão   Nórdica')).toBe('flexao nordica');
    expect(normalizarNomeExercicio('Supino Comp TNG ')).toBe('supino comp tng');
    expect(normalizarNomeExercicio('Elevação pélvica;')).toBe('elevacao pelvica');
  });

  it('variações continuam diferentes', () => {
    const nomes = ['Agachamento livre', 'Agachamento barra alta', 'Agachamento máquina'];
    expect(new Set(nomes.map(normalizarNomeExercicio)).size).toBe(3);
  });

  it('vazio e nulo viram texto vazio', () => {
    expect(normalizarNomeExercicio(null)).toBe('');
    expect(normalizarNomeExercicio(undefined)).toBe('');
    expect(normalizarNomeExercicio(' . ')).toBe('');
  });
});
