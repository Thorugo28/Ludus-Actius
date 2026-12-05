import {
  Grade,
  endereco,
  indiceColuna,
  letraColuna,
  normalizar,
  separarEndereco,
  texto,
} from './celulas';

describe('células', () => {
  it('converte colunas e endereços', () => {
    expect(indiceColuna('A')).toBe(1);
    expect(indiceColuna('ab')).toBe(28);
    expect(letraColuna(1)).toBe('A');
    expect(letraColuna(28)).toBe('AB');
    expect(letraColuna(52)).toBe('AZ');
    expect(endereco(26, 3)).toBe('Z3');
    expect(separarEndereco('AB12')).toEqual({ coluna: 28, linha: 12 });
    expect(() => separarEndereco('12')).toThrow();
  });

  it('normaliza rótulos (acento, caixa, quebra de linha)', () => {
    expect(normalizar('Tempo de\nIntervalo')).toBe('tempo de intervalo');
    expect(normalizar('  SÁBADO ')).toBe('sabado');
    expect(normalizar({ data: '2026-01-02' })).toBe('2026-01-02');
    expect(normalizar(undefined)).toBe('');
    expect(normalizar(null)).toBe('');
    expect(normalizar(3)).toBe('3');
  });

  it('texto nulo para vazio', () => {
    expect(texto(' a ')).toBe('a');
    expect(texto('  ')).toBeNull();
    expect(texto(undefined)).toBeNull();
    expect(texto({ data: '2026-01-02' })).toBe('2026-01-02');
  });

  it('Grade procura por rótulo dentro dos limites', () => {
    const g = new Grade({ nome: 'X', celulas: { B2: 'Nome', C5: 'Nome', A9: 'outro' } });
    expect(g.ultimaLinha).toBe(9);
    expect(g.procurar((r) => r === 'nome')).toEqual({ coluna: 2, linha: 2 });
    expect(g.procurar((r) => r === 'nome', { linhaDe: 3 })).toEqual({ coluna: 3, linha: 5 });
    expect(g.procurar((r) => r === 'nome', { linhaAte: 1 })).toBeNull();
    expect(g.colunasDaLinha(5)).toEqual([3]);
  });
});
