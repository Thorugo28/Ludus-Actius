import { TestBed } from '@angular/core/testing';
import { provideSupabaseFake } from '@testing/supabase-fake';
import { CatalogoRepository } from './catalogo.repository';
import { filtrarCatalogo, montarCatalogo } from './catalogo.types';
import { CatalogoMockDb, CatalogoMockRepository } from './mock/catalogo-mock';

const EXERCICIOS = [
  {
    id: 'e1',
    nome: 'Agachamento',
    nome_normalizado: 'agachamento',
    apelidos: ['agachamento livre'],
    levantamento_base: 'agachamento',
  },
  { id: 'e2', nome: 'Remada', nome_normalizado: 'remada', apelidos: [], levantamento_base: null },
];
const USADOS = [
  {
    nome_normalizado: 'agachamento',
    nome: 'Agachamento',
    exercicio_id: 'e1',
    ocorrencias: 10,
    alunos: 2,
    ultimo_uso: '2026-11-30',
  },
  {
    nome_normalizado: 'agachamento livre',
    nome: 'Agachamento livre',
    exercicio_id: 'e1',
    ocorrencias: 3,
    alunos: 1,
    ultimo_uso: null,
  },
  {
    nome_normalizado: 'flexao nordica',
    nome: 'Flexão Nórdica',
    exercicio_id: null,
    ocorrencias: 5,
    alunos: 1,
    ultimo_uso: null,
  },
  {
    nome_normalizado: null,
    nome: null,
    exercicio_id: null,
    ocorrencias: null,
    alunos: null,
    ultimo_uso: null,
  },
];

describe('catálogo de exercícios', () => {
  it('monta itens do catálogo com os nomes e os nomes soltos, mais usados primeiro', () => {
    const itens = montarCatalogo(EXERCICIOS, USADOS);
    expect(itens.map((i) => [i.nome, i.id, i.ocorrencias])).toEqual([
      ['Agachamento', 'e1', 13],
      ['Flexão Nórdica', null, 5],
      ['Remada', 'e2', 0],
    ]);
    expect(itens[0].nomes.map((n) => n.nome)).toEqual(['Agachamento', 'Agachamento livre']);
    expect(itens[0].levantamentoBase).toBe('agachamento');
  });

  it('busca por qualquer nome, sem acento', () => {
    const itens = montarCatalogo(EXERCICIOS, USADOS);
    expect(filtrarCatalogo(itens, 'flexao').map((i) => i.nome)).toEqual(['Flexão Nórdica']);
    expect(filtrarCatalogo(itens, 'LIVRE').map((i) => i.nome)).toEqual(['Agachamento']);
    expect(filtrarCatalogo(itens, ' ')).toHaveLength(3);
  });

  describe('Supabase', () => {
    function iniciar() {
      const { fake, provider } = provideSupabaseFake();
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provider] });
      return { fake, repo: TestBed.inject(CatalogoRepository) };
    }

    it('lista juntando exercicios + exercicios_usados', async () => {
      const { fake, repo } = iniciar();
      fake.responder('exercicios', { data: EXERCICIOS });
      fake.responder('exercicios_usados', { data: USADOS });
      expect(await repo.listar()).toHaveLength(3);
      fake.responder('exercicios', { error: { message: 'x' } });
      await expect(repo.listar()).rejects.toMatchObject({ message: 'x' });
      fake.responder('exercicios', { data: [] });
      fake.responder('exercicios_usados', { error: { message: 'y' } });
      await expect(repo.listar()).rejects.toMatchObject({ message: 'y' });
    });

    it('juntar e definir base chamam a RPC; conflito vira mensagem em português', async () => {
      const { fake, repo } = iniciar();
      fake.responder('rpc:juntar_exercicios', {});
      await repo.juntar(['a', 'b'], 'A');
      expect(fake.ultima('rpc:juntar_exercicios')?.metodos[0]).toEqual([
        'rpc',
        [{ p_nomes: ['a', 'b'], p_nome_principal: 'A' }],
      ]);
      const item = montarCatalogo(EXERCICIOS, USADOS)[1];
      await repo.definirLevantamentoBase(item, 'terra');
      expect(fake.ultima('rpc:juntar_exercicios')?.metodos[0]).toEqual([
        'rpc',
        [
          {
            p_nomes: ['flexao nordica'],
            p_nome_principal: 'Flexão Nórdica',
            p_levantamento_base: 'terra',
          },
        ],
      ]);
      fake.responder('rpc:juntar_exercicios', {
        error: { message: 'NOME_EM_OUTRO_EXERCICIO', code: '23505' },
      });
      await expect(repo.juntar(['a'], 'A')).rejects.toMatchObject({ code: 'CONFLITO' });
      fake.responder('rpc:juntar_exercicios', { error: { message: 'outro' } });
      await expect(repo.juntar(['a'], 'A')).rejects.toMatchObject({ message: 'outro' });
    });

    it('desmarcar base e separar atualizam a tabela', async () => {
      const { fake, repo } = iniciar();
      const [agach, solto] = montarCatalogo(EXERCICIOS, USADOS);
      fake.responder('exercicios', {});
      await repo.definirLevantamentoBase(agach, null);
      expect(fake.ultima('exercicios')?.metodos).toContainEqual([
        'update',
        [{ levantamento_base: null }],
      ]);
      await repo.definirLevantamentoBase(solto, null);
      fake.responder('exercicios', { data: { apelidos: ['agachamento livre', 'x'] } });
      await repo.separar('e1', 'Agachamento livre');
      expect(fake.ultima('exercicios')?.metodos).toContainEqual(['update', [{ apelidos: ['x'] }]]);
      fake.responder('exercicios', { error: { message: 'z' } });
      await expect(repo.separar('e1', 'x')).rejects.toMatchObject({ message: 'z' });
      await expect(repo.definirLevantamentoBase(agach, null)).rejects.toMatchObject({
        message: 'z',
      });
    });
  });

  describe('mock (imita o banco)', () => {
    let repo: CatalogoMockRepository;
    beforeEach(() => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [{ provide: CatalogoRepository, useClass: CatalogoMockRepository }],
      });
      TestBed.inject(CatalogoMockDb).latenciaMs = 0;
      repo = TestBed.inject(CatalogoRepository) as CatalogoMockRepository;
    });

    it('"Agachamento." já conta como Agachamento; juntar, base e separar', async () => {
      let itens = await repo.listar();
      const agach = itens.find((i) => i.nome === 'Agachamento');
      expect(agach?.ocorrencias).toBe(22);

      const pausa = itens.find((i) => i.nome === 'Supino Comp com Pausa')!;
      const pausado = itens.find((i) => i.nome === 'Supino Comp Pausado')!;
      await repo.juntar(
        [...pausa.nomes, ...pausado.nomes].map((n) => n.nomeNormalizado),
        'Supino Comp Pausado',
      );
      itens = await repo.listar();
      const junto = itens.find((i) => i.nome === 'Supino Comp Pausado')!;
      expect(junto.id).not.toBeNull();
      expect(junto.nomes.map((n) => n.nome)).toEqual([
        'Supino Comp Pausado',
        'Supino Comp com Pausa',
      ]);

      await repo.definirLevantamentoBase(junto, 'supino');
      itens = await repo.listar();
      expect(itens.filter((i) => i.levantamentoBase === 'supino').map((i) => i.nome)).toEqual([
        'Supino Comp Pausado',
      ]);

      await repo.separar(junto.id!, 'supino comp com pausa');
      itens = await repo.listar();
      expect(itens.find((i) => i.nome === 'Supino Comp com Pausa')?.id).toBeNull();

      await repo.definirLevantamentoBase(
        itens.find((i) => i.nome === 'Supino Comp Pausado')!,
        null,
      );
      itens = await repo.listar();
      expect(itens.some((i) => i.levantamentoBase === 'supino')).toBe(false);
    });
  });
});
