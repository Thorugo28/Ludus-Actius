import { TestBed } from '@angular/core/testing';
import { makeDia } from '@testing/factories/treino.factories';
import { CHAVE_FILA, FilaReenvio, chaveDaSerie, chaveDoExercicio } from './fila-reenvio';

describe('FilaReenvio', () => {
  beforeEach(() => localStorage.clear());

  function criar(): FilaReenvio {
    TestBed.resetTestingModule();
    return TestBed.inject(FilaReenvio);
  }

  it('guarda uma operação por chave e persiste no localStorage', () => {
    const fila = criar();
    const serie = { numero: 1, cargaKg: 100, cargaTexto: null, reps: 5, feita: true };
    fila.colocar({ tipo: 'serie', diaId: 'dia-1', exercicioId: 'ex-1', serie });
    const op = fila.colocar({
      tipo: 'serie',
      diaId: 'dia-1',
      exercicioId: 'ex-1',
      serie: { ...serie, reps: 4 },
    });
    expect(fila.tamanho()).toBe(1);
    expect(op.chave).toBe(chaveDaSerie('ex-1', 1));
    expect(JSON.parse(localStorage.getItem(CHAVE_FILA) ?? '{}')[op.chave].serie.reps).toBe(4);
    expect(criar().tamanho()).toBe(1);
  });

  it('não retira uma operação mais nova da mesma chave', () => {
    const fila = criar();
    const antiga = fila.colocar({
      tipo: 'exercicio',
      diaId: 'dia-1',
      exercicioId: 'ex-1',
      alteracao: { naoFeito: true },
    });
    const nova = fila.colocar({
      tipo: 'exercicio',
      diaId: 'dia-1',
      exercicioId: 'ex-1',
      alteracao: { naoFeito: false },
    });
    fila.retirar(antiga);
    expect(fila.obter(chaveDoExercicio('ex-1'))).toEqual(nova);
    fila.retirar(nova);
    expect(fila.tamanho()).toBe(0);
    expect(localStorage.getItem(CHAVE_FILA)).toBeNull();
  });

  it('reaplica no dia o que ainda não foi enviado', () => {
    const fila = criar();
    fila.colocar({
      tipo: 'serie',
      diaId: 'dia-1',
      exercicioId: 'ex-1',
      serie: { numero: 6, cargaKg: 90, cargaTexto: null, reps: 3, feita: true },
    });
    fila.colocar({ tipo: 'remover-serie', diaId: 'dia-1', exercicioId: 'ex-1', numero: 2 });
    fila.colocar({
      tipo: 'exercicio',
      diaId: 'dia-1',
      exercicioId: 'ex-1',
      alteracao: { intervaloTexto: '2 min' },
    });
    fila.colocar({ tipo: 'remover-serie', diaId: 'dia-2', exercicioId: 'ex-9', numero: 1 });
    const dia = fila.aplicarPendentes(makeDia());
    expect(dia.exercicios[0].series.map((s) => s.numero)).toEqual([6]);
    expect(dia.exercicios[0].prescricao.intervaloTexto).toBe('2 min');
    expect(fila.doDia('dia-2')).toHaveLength(1);
  });

  it('ignora fila corrompida no storage', () => {
    localStorage.setItem(CHAVE_FILA, '{quebrado');
    expect(criar().tamanho()).toBe(0);
  });
});
