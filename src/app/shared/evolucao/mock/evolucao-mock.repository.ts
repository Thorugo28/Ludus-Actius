import { Injectable, Provider, inject } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { Levantamento } from '@shared/types/treino';
import {
  DadosEvolucao,
  GrupoExercicio,
  MarcaE1rm,
  NovaMarcaManual,
  RegistroExercicio,
} from '../evolucao.types';
import { EvolucaoRepository } from '../evolucao.repository';

/** Dados falsos de 10 semanas para o modo demonstração, E2E e testes de tela. */

function dataIso(diasAtras: number, hoje = new Date()): string {
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - diasAtras);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const GRUPOS: Readonly<Record<string, GrupoExercicio>> = {
  agachamento: {
    chave: 'cat:ex-agachamento',
    nome: 'Agachamento',
    levantamentoBase: 'agachamento',
  },
  barraAlta: {
    chave: 'nome:agachamento barra alta',
    nome: 'Agachamento barra alta',
    levantamentoBase: null,
  },
  supino: { chave: 'cat:ex-supino', nome: 'Supino', levantamentoBase: 'supino' },
  supinoPausado: {
    chave: 'nome:supino comp pausado',
    nome: 'Supino Comp Pausado',
    levantamentoBase: null,
  },
  terra: { chave: 'cat:ex-terra', nome: 'Levantamento terra', levantamentoBase: 'terra' },
};

interface Modelo {
  readonly grupo: GrupoExercicio;
  readonly nomeOriginal: string;
  readonly dia: number;
  readonly posicao: number;
  readonly cargaInicial: number;
  readonly passo: number;
  readonly reps: number;
  readonly series: number;
  readonly rpe: readonly [number, number];
}

const MODELOS: readonly Modelo[] = [
  {
    grupo: GRUPOS['agachamento'],
    nomeOriginal: 'Agachamento.',
    dia: 1,
    posicao: 1,
    cargaInicial: 140,
    passo: 2.5,
    reps: 5,
    series: 4,
    rpe: [7, 8],
  },
  {
    grupo: GRUPOS['barraAlta'],
    nomeOriginal: 'Agachamento barra alta',
    dia: 3,
    posicao: 2,
    cargaInicial: 110,
    passo: 2.5,
    reps: 6,
    series: 3,
    rpe: [7, 7],
  },
  {
    grupo: GRUPOS['supino'],
    nomeOriginal: 'Supino',
    dia: 2,
    posicao: 1,
    cargaInicial: 95,
    passo: 1.25,
    reps: 5,
    series: 4,
    rpe: [8, 8],
  },
  {
    grupo: GRUPOS['supinoPausado'],
    nomeOriginal: 'Supino Comp Pausado',
    dia: 4,
    posicao: 1,
    cargaInicial: 85,
    passo: 1.25,
    reps: 3,
    series: 3,
    rpe: [7, 8],
  },
  {
    grupo: GRUPOS['terra'],
    nomeOriginal: 'Levantamento Terra',
    dia: 3,
    posicao: 1,
    cargaInicial: 170,
    passo: 2.5,
    reps: 4,
    series: 3,
    rpe: [8, 8],
  },
];

const SEMANAS = 10;

export function registrosDemo(hoje = new Date()): RegistroExercicio[] {
  const saida: RegistroExercicio[] = [];
  for (let s = 1; s <= SEMANAS; s++) {
    // Semana 6 é de descarga: carga menor.
    const deload = s === 6;
    for (const m of MODELOS) {
      const carga = m.cargaInicial + m.passo * (s - 1) - (deload ? 10 : 0);
      const diasAtras = (SEMANAS - s) * 7 + (7 - m.dia);
      saida.push({
        exercicioId: `ex-${s}-${m.dia}-${m.posicao}`,
        grupo: m.grupo,
        nomeOriginal: m.nomeOriginal,
        semanaId: `semana-demo-${s}`,
        semanaNumero: s,
        cicloNome: s <= 5 ? 'Ciclo de base' : 'Ciclo de força',
        diaNumero: m.dia,
        posicao: m.posicao,
        data: dataIso(diasAtras, hoje),
        prescricao: {
          seriesQtd: m.series,
          seriesTexto: null,
          repsMin: m.reps,
          repsMax: m.reps,
          repsTexto: null,
          cargaKg: null,
          cargaTexto: null,
          rpeMin: m.rpe[0],
          rpeMax: m.rpe[1],
        },
        series: Array.from({ length: m.series }, (_, i) => ({
          numero: i + 1,
          cargaKg: carga,
          cargaTexto: null,
          // Última série com uma repetição a menos de vez em quando.
          reps: i === m.series - 1 && s % 3 === 0 ? m.reps - 1 : m.reps,
          feita: true,
        })),
        naoFeito: false,
      });
    }
  }
  return saida;
}

function cabecalho(
  id: string,
  lev: Levantamento,
  kg: number,
  semana: number,
  hoje: Date,
): MarcaE1rm {
  return {
    id,
    levantamento: lev,
    e1rmKg: kg,
    cargaKg: kg,
    reps: 1,
    data: dataIso((SEMANAS - semana) * 7 + 6, hoje),
    origem: 'cabecalho',
    observacao: null,
    semanaNumero: semana,
  };
}

export function marcasDemo(hoje = new Date()): MarcaE1rm[] {
  return [
    cabecalho('m-1', 'agachamento', 170, 1, hoje),
    cabecalho('m-2', 'supino', 115, 1, hoje),
    cabecalho('m-3', 'terra', 205, 1, hoje),
    cabecalho('m-4', 'agachamento', 177.5, 6, hoje),
    cabecalho('m-5', 'supino', 117.5, 6, hoje),
    cabecalho('m-6', 'terra', 212.5, 6, hoje),
    {
      id: 'm-7',
      levantamento: 'agachamento',
      e1rmKg: 182.5,
      cargaKg: 182.5,
      reps: 1,
      data: dataIso(5, hoje),
      origem: 'manual',
      observacao: 'Técnica bem mais firme no top set.',
      semanaNumero: null,
    },
  ];
}

@Injectable({ providedIn: 'root' })
export class EvolucaoMockDb {
  registros: RegistroExercicio[] = registrosDemo();
  marcas: MarcaE1rm[] = marcasDemo();
  /** Atraso simulado das chamadas (0 nos testes). */
  latenciaMs = 150;
  private sequencia = 100;

  espera(): Promise<void> {
    return new Promise((r) => setTimeout(r, this.latenciaMs));
  }

  novoId(): string {
    return `m-${++this.sequencia}`;
  }
}

@Injectable()
export class EvolucaoMockRepository extends EvolucaoRepository {
  private readonly db = inject(EvolucaoMockDb);

  async buscar(): Promise<DadosEvolucao> {
    await this.db.espera();
    return { registros: [...this.db.registros], marcas: [...this.db.marcas] };
  }

  async registrarMarca(_alunoId: string, nova: NovaMarcaManual): Promise<MarcaE1rm> {
    await this.db.espera();
    if (!(nova.e1rmKg > 0 && nova.e1rmKg < 1000)) {
      throw ErrorAdapter.deCodigo('DADOS_INVALIDOS', {
        title: 'E1RM inválido',
        userMessage: 'Informe um E1RM entre 1 e 999 kg.',
      });
    }
    const marca: MarcaE1rm = {
      id: this.db.novoId(),
      levantamento: nova.levantamento,
      e1rmKg: nova.e1rmKg,
      cargaKg: nova.e1rmKg,
      reps: 1,
      data: nova.data,
      origem: 'manual',
      observacao: nova.observacao?.trim() || null,
      semanaNumero: null,
    };
    this.db.marcas = [...this.db.marcas, marca];
    return marca;
  }

  async removerMarca(marcaId: string): Promise<void> {
    await this.db.espera();
    this.db.marcas = this.db.marcas.filter((m) => m.id !== marcaId || m.origem !== 'manual');
  }
}

/** Troca o repositório do histórico/evolução pelo de mock (modo demonstração). */
export function provideEvolucaoDemo(): Provider[] {
  return [{ provide: EvolucaoRepository, useClass: EvolucaoMockRepository }];
}
