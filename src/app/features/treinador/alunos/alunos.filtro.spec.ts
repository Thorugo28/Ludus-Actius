import { AlunoPainel } from '../data/painel.types';
import { filtrarAlunos } from './alunos.filtro';

function aluno(p: Partial<AlunoPainel>): AlunoPainel {
  return {
    id: p.nome ?? 'x',
    nome: 'X',
    email: 'x@x.test',
    categoria: null,
    pesoCorporal: null,
    observacoes: null,
    ativo: true,
    vinculado: true,
    desativadoEm: null,
    criadoEm: '',
    ultimoTreino: null,
    semanasSemFeedback: 0,
    ultimoIncomodo: null,
    ultimaSemana: null,
    ...p,
  };
}

const lista = [
  aluno({ nome: 'Zé', categoria: '93kg' }),
  aluno({ nome: 'Ana', semanasSemFeedback: 2 }),
  aluno({ nome: 'Bia', ultimoIncomodo: 'x' }),
  aluno({ nome: 'Caio', vinculado: false, email: 'caio@exemplo.test' }),
  aluno({ nome: 'Duda', ativo: false, ultimoIncomodo: 'x' }),
  aluno({ nome: 'Édson' }),
];
const nomes = (l: AlunoPainel[]) => l.map((a) => a.nome);

describe('filtro da lista de alunos', () => {
  it('ativos (com convites pendentes), alertas primeiro', () => {
    expect(nomes(filtrarAlunos(lista, { busca: '', status: 'ativos' }))).toEqual([
      'Bia',
      'Ana',
      'Caio',
      'Édson',
      'Zé',
    ]);
  });

  it('por situação', () => {
    expect(nomes(filtrarAlunos(lista, { busca: '', status: 'pendentes' }))).toEqual(['Caio']);
    expect(nomes(filtrarAlunos(lista, { busca: '', status: 'desativados' }))).toEqual(['Duda']);
    expect(filtrarAlunos(lista, { busca: '', status: 'todos' }).at(-1)?.nome).toBe('Duda');
  });

  it('busca sem acento por nome, e-mail ou categoria', () => {
    expect(nomes(filtrarAlunos(lista, { busca: 'edson', status: 'todos' }))).toEqual(['Édson']);
    expect(nomes(filtrarAlunos(lista, { busca: 'EXEMPLO', status: 'todos' }))).toEqual(['Caio']);
    expect(nomes(filtrarAlunos(lista, { busca: '93', status: 'todos' }))).toEqual(['Zé']);
  });
});
