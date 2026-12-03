import { StateBase } from './state-base';

describe('StateBase', () => {
  it('começa vazio e sem carregar', () => {
    const estado = new StateBase<number>();
    expect(estado.data()).toBeNull();
    expect(estado.isLoading()).toBe(false);
    expect(estado.error()).toBeNull();
    expect(estado.temDados()).toBe(false);
  });

  it('marca carregando e guarda o resultado', async () => {
    const estado = new StateBase<string[]>();
    let resolver!: (v: string[]) => void;
    const promessa = estado.run(() => new Promise((r) => (resolver = r)));
    expect(estado.isLoading()).toBe(true);
    resolver(['a']);
    await promessa;
    expect(estado.isLoading()).toBe(false);
    expect(estado.data()).toEqual(['a']);
    expect(estado.lastUpdated()).not.toBeNull();
  });

  it('traduz o erro com o ErrorAdapter e mantém os dados anteriores', async () => {
    const estado = new StateBase<number>();
    await estado.run(async () => 1);
    await estado.run(async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(estado.error()?.code).toBe('SEM_CONEXAO');
    expect(estado.data()).toBe(1);
    expect(estado.isLoading()).toBe(false);
  });

  it('descarta o resultado de uma execução antiga', async () => {
    const estado = new StateBase<string>();
    let resolverLenta!: (v: string) => void;
    const lenta = estado.run(() => new Promise((r) => (resolverLenta = r)));
    await estado.run(async () => 'nova');
    resolverLenta('velha');
    await lenta;
    expect(estado.data()).toBe('nova');
  });

  it('descarta o erro de uma execução antiga', async () => {
    const estado = new StateBase<string>();
    let rejeitar!: (e: unknown) => void;
    const lenta = estado.run(() => new Promise((_, r) => (rejeitar = r)));
    await estado.run(async () => 'ok');
    rejeitar(new Error('antiga'));
    await lenta;
    expect(estado.error()).toBeNull();
  });

  it('patch atualiza os dados de forma otimista', async () => {
    const estado = new StateBase<number[]>();
    estado.patch((d) => [...d, 9]);
    expect(estado.data()).toBeNull();
    await estado.run(async () => [1]);
    estado.patch((d) => [...d, 2]);
    expect(estado.data()).toEqual([1, 2]);
  });

  it('setData, setError e reset', () => {
    const estado = new StateBase<string>();
    estado.setData('x');
    expect(estado.data()).toBe('x');
    estado.setError({ status: 500 });
    expect(estado.error()?.code).toBe('ERRO_SERVIDOR');
    estado.reset();
    expect(estado.state()).toEqual({
      data: null,
      error: null,
      isLoading: false,
      lastUpdated: null,
    });
  });
});
