import { TestBed } from '@angular/core/testing';
import { makeDiaResumo, makeSemanaAtual } from '@testing/factories/treino.factories';
import { SemanaState } from './semana.state';
import { TreinoRepository } from './treino.repository';

describe('SemanaState', () => {
  it('carrega uma vez, atualiza o resumo de um dia e reinicia', async () => {
    const buscarSemanaAtual = vi.fn().mockResolvedValue(makeSemanaAtual());
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: TreinoRepository, useValue: { buscarSemanaAtual } }],
    });
    const state = TestBed.inject(SemanaState);
    expect(state.carregada()).toBe(false);
    await state.carregarSeNecessario();
    await state.carregarSeNecessario();
    expect(buscarSemanaAtual).toHaveBeenCalledTimes(1);
    expect(state.dias()).toHaveLength(3);

    state.atualizarDia(makeDiaResumo({ id: 'dia-2', numero: 2, status: 'em-andamento' }));
    expect(state.dias()[1].status).toBe('em-andamento');

    state.reset();
    expect(state.dias()).toEqual([]);
  });

  it('semana nula conta como carregada (nenhuma publicada)', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: TreinoRepository,
          useValue: { buscarSemanaAtual: vi.fn().mockResolvedValue(null) },
        },
      ],
    });
    const state = TestBed.inject(SemanaState);
    await state.carregar();
    expect(state.carregada()).toBe(true);
    expect(state.semana()).toBeNull();
    state.atualizarDia(makeDiaResumo());
    expect(state.semana()).toBeNull();
  });
});
