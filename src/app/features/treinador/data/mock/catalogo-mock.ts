import { Injectable, inject } from '@angular/core';
import { Levantamento } from '@shared/types/treino';
import { normalizarNomeExercicio } from '@shared/utils/nome-exercicio';
import { CatalogoRepository } from '../catalogo.repository';
import {
  ItemCatalogo,
  LinhaExercicioCatalogo,
  LinhaNomeUsado,
  montarCatalogo,
} from '../catalogo.types';

/** Nomes da planilha de teste do Miguel (com as grafias que aparecem lá). */
const USADOS: readonly [string, number, number][] = [
  ['Agachamento', 18, 3],
  ['Agachamento.', 4, 1],
  ['Agachamento barra alta', 6, 2],
  ['Agachamento máquina', 3, 1],
  ['Supino', 20, 3],
  ['Supino Comp Pausado', 5, 1],
  ['Supino Comp com Pausa', 4, 1],
  ['Supino Comp TNG', 6, 2],
  ['Levantamento Terra', 14, 3],
  ['Terra em cima da anilha', 4, 1],
  ['Zercher Squat', 3, 1],
  ['Flexão Nórdica', 8, 2],
  ['Elevação Pélvica', 8, 2],
];

/** Catálogo em memória que imita o banco (trigger + `juntar_exercicios`). */
@Injectable({ providedIn: 'root' })
export class CatalogoMockDb {
  exercicios: LinhaExercicioCatalogo[] = [
    {
      id: 'ex-agachamento',
      nome: 'Agachamento',
      nome_normalizado: 'agachamento',
      apelidos: [],
      levantamento_base: 'agachamento',
    },
    {
      id: 'ex-supino',
      nome: 'Supino',
      nome_normalizado: 'supino',
      apelidos: [],
      levantamento_base: 'supino',
    },
    {
      id: 'ex-terra',
      nome: 'Levantamento terra',
      nome_normalizado: 'levantamento terra',
      apelidos: [],
      levantamento_base: 'terra',
    },
  ];
  latenciaMs = 150;
  private sequencia = 0;

  usados(): LinhaNomeUsado[] {
    const mapa = new Map<string, LinhaNomeUsado>();
    for (const [nome, ocorrencias, alunos] of USADOS) {
      const n = normalizarNomeExercicio(nome);
      const atual = mapa.get(n);
      if (atual) {
        atual.ocorrencias = (atual.ocorrencias ?? 0) + ocorrencias;
        continue;
      }
      mapa.set(n, {
        nome_normalizado: n,
        nome,
        exercicio_id: null,
        ocorrencias,
        alunos,
        ultimo_uso: null,
      });
    }
    return [...mapa.values()];
  }

  espera(): Promise<void> {
    return new Promise((r) => setTimeout(r, this.latenciaMs));
  }

  novoId(): string {
    return `ex-novo-${++this.sequencia}`;
  }
}

@Injectable()
export class CatalogoMockRepository extends CatalogoRepository {
  private readonly db = inject(CatalogoMockDb);

  async listar(): Promise<ItemCatalogo[]> {
    await this.db.espera();
    return montarCatalogo(this.db.exercicios, this.db.usados());
  }

  async juntar(nomes: readonly string[], nomePrincipal: string): Promise<void> {
    await this.db.espera();
    this.juntarAgora(nomes, nomePrincipal, null);
  }

  async separar(itemId: string, nomeNormalizado: string): Promise<void> {
    await this.db.espera();
    this.db.exercicios = this.db.exercicios.map((e) =>
      e.id === itemId ? { ...e, apelidos: e.apelidos.filter((a) => a !== nomeNormalizado) } : e,
    );
  }

  async definirLevantamentoBase(item: ItemCatalogo, base: Levantamento | null): Promise<void> {
    await this.db.espera();
    if (base === null) {
      this.db.exercicios = this.db.exercicios.map((e) =>
        e.id === item.id ? { ...e, levantamento_base: null } : e,
      );
      return;
    }
    this.juntarAgora(
      item.nomes.map((n) => n.nomeNormalizado),
      item.nome,
      base,
    );
  }

  private juntarAgora(
    nomes: readonly string[],
    principal: string,
    base: Levantamento | null,
  ): void {
    const alvo = normalizarNomeExercicio(principal);
    const todos = new Set([...nomes, principal].map(normalizarNomeExercicio).filter(Boolean));
    const envolvidos = this.db.exercicios.filter(
      (e) => todos.has(e.nome_normalizado) || e.apelidos.some((a) => todos.has(a)),
    );
    envolvidos.forEach((e) => [e.nome_normalizado, ...e.apelidos].forEach((n) => todos.add(n)));
    const manter = envolvidos.find((e) => e.nome_normalizado === alvo);
    const baseFinal =
      base ??
      manter?.levantamento_base ??
      envolvidos.find((e) => e.levantamento_base)?.levantamento_base ??
      null;
    const resto = this.db.exercicios
      .filter((e) => !envolvidos.includes(e))
      .map((e) =>
        baseFinal && e.levantamento_base === baseFinal ? { ...e, levantamento_base: null } : e,
      );
    todos.delete(alvo);
    this.db.exercicios = [
      ...resto,
      {
        id: manter?.id ?? this.db.novoId(),
        nome: principal.trim(),
        nome_normalizado: alvo,
        apelidos: [...todos].sort(),
        levantamento_base: baseFinal,
      },
    ];
  }
}
