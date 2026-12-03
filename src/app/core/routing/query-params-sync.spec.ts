import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { convertToParamMap, provideRouter, Router } from '@angular/router';
import {
  escreverQueryParams,
  injectQueryParamsSync,
  lerQueryParams,
  param,
  QueryParamsSchema,
} from './query-params-sync';

interface Filtro {
  busca: string;
  status: 'ativos' | 'inativos' | 'todos';
  pagina: number;
  arquivados: boolean;
  de: string | null;
}

const schema: QueryParamsSchema<Filtro> = {
  busca: param.texto(),
  status: param.opcao(['ativos', 'inativos', 'todos'] as const, 'ativos'),
  pagina: param.numero(1),
  arquivados: param.booleano(false),
  de: param.data(),
};

describe('lerQueryParams', () => {
  it('converte os tipos e ignora chaves fora do schema', () => {
    const valores = lerQueryParams(
      schema,
      convertToParamMap({
        busca: ' ana ',
        status: 'todos',
        pagina: '3',
        arquivados: '1',
        de: '2026-12-01',
        intruso: 'x',
      }),
    );
    expect(valores).toEqual({
      busca: 'ana',
      status: 'todos',
      pagina: 3,
      arquivados: true,
      de: '2026-12-01',
    });
    expect('intruso' in valores).toBe(false);
  });

  it('cai no padrão quando vem lixo (nunca NaN)', () => {
    const valores = lerQueryParams(
      schema,
      convertToParamMap({ status: 'xpto', pagina: 'abc', arquivados: 'talvez', de: '01/12/2026' }),
    );
    expect(valores).toEqual({
      busca: '',
      status: 'ativos',
      pagina: 1,
      arquivados: false,
      de: null,
    });
  });

  it('aceita número com vírgula e booleano "false"/"0"', () => {
    const valores = lerQueryParams(schema, convertToParamMap({ pagina: '2,5', arquivados: '0' }));
    expect(valores.pagina).toBe(2.5);
    expect(valores.arquivados).toBe(false);
    expect(lerQueryParams(schema, convertToParamMap({ pagina: ' ' })).pagina).toBe(1);
  });
});

describe('escreverQueryParams', () => {
  it('omite padrões e escreve o resto', () => {
    expect(
      escreverQueryParams(schema, { busca: 'ana', status: 'ativos', pagina: 2, arquivados: true }),
    ).toEqual({ busca: 'ana', status: null, pagina: '2', arquivados: 'true' });
  });

  it('remove data nula e ignora chaves desconhecidas', () => {
    const saida = escreverQueryParams(schema, { de: null, ...({ outro: 1 } as object) });
    expect(saida).toEqual({ de: null });
  });

  it('usa a comparação customizada quando existe', () => {
    const lista = {
      lista: {
        padrao: [] as string[],
        ler: (v: string) => v.split(','),
        escrever: (v: string[]) => v.join(','),
        igual: (a: string[], b: string[]) => a.join() === b.join(),
      },
    };
    expect(escreverQueryParams(lista, { lista: [] })).toEqual({ lista: null });
    expect(escreverQueryParams(lista, { lista: ['a', 'b'] })).toEqual({ lista: 'a,b' });
  });
});

@Component({ template: '' })
class FiltroHost {
  readonly filtro = injectQueryParamsSync(schema);
}

describe('injectQueryParamsSync', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'lista', component: FiltroHost }])],
    });
  });

  it('lê da URL e atualiza a URL sem os valores padrão', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/lista?busca=ana&pagina=x');
    const fixture = TestBed.createComponent(FiltroHost);
    const { filtro } = fixture.componentInstance;

    expect(filtro.valores().busca).toBe('ana');
    expect(filtro.valores().pagina).toBe(1);

    await filtro.atualizar({ status: 'todos', pagina: 1 });
    expect(router.url).toBe('/lista?busca=ana&status=todos');

    await filtro.limpar();
    expect(router.url).toBe('/lista');
  });
});
