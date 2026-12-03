import { destinoSeguro, ROTAS } from './route-paths';

describe('ROTAS', () => {
  it('monta caminhos com parâmetros codificados', () => {
    expect(ROTAS.app.treino('dia 1')).toBe('/app/treino/dia%201');
    expect(ROTAS.painel.aluno('a1')).toBe('/painel/alunos/a1');
    expect(ROTAS.painel.semana('a1', 's2')).toBe('/painel/alunos/a1/semanas/s2');
    expect(ROTAS.painel.importar('a1')).toBe('/painel/alunos/a1/importar');
  });
});

describe('destinoSeguro', () => {
  it('aceita caminhos internos', () => {
    expect(destinoSeguro('/app/historico?exercicio=supino')).toBe(
      '/app/historico?exercicio=supino',
    );
  });

  it.each([null, undefined, '', 'https://mal.example', '//mal.example', '/\\mal.example', 'app'])(
    'recusa %s',
    (valor) => {
      expect(destinoSeguro(valor)).toBeNull();
    },
  );
});
