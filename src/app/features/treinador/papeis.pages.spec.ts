import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DEFAULT_OPTIONS } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { PERFIS_MOCK } from '@core/auth/auth.facade';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideAuthFake } from '@testing/auth-fake';
import { provideSupabaseFake } from '@testing/supabase-fake';
import { AlunoDetalhePage } from './aluno-detalhe/aluno-detalhe.page';
import { AlunosPage } from './alunos/alunos.page';
import {
  OUTRO_TREINADOR_ID,
  TreinadorMockDb,
  provideDadosTreinadorDemo,
} from './data/mock/repositorios-treinador-mock';
import { TreinadoresRepository } from './data/treinadores.repository';
import { SemanaPage } from './semana/semana.page';
import { TreinadoresPage } from './treinadores/treinadores.page';

/** Treinador comum logado (o "Outro Treinador" da demonstração, responsável só pela Bruna). */
const TREINADOR_COMUM = {
  id: OUTRO_TREINADOR_ID,
  nome: 'Outro Treinador',
  email: 'outro.treinador@exemplo.test',
  papel: 'treinador' as const,
};

describe('papéis no painel', () => {
  let comum = false;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideDadosTreinadorDemo(),
        provideRouter([]),
        {
          provide: MAT_DIALOG_DEFAULT_OPTIONS,
          useValue: { autoFocus: false, restoreFocus: false },
        },
      ],
    });
  });

  /** Renderiza como treinador mestre (padrão da demonstração) ou como treinador comum. */
  function renderizar<T>(componente: Type<T>, inputs: Record<string, unknown> = {}) {
    const auth = provideAuthFake('treinador');
    if (comum) auth.fake.comoPerfil(TREINADOR_COMUM);
    return render(componente, {
      inputs: inputs as never,
      providers: [auth.provider],
      configureTestBed: () => {
        const db = TestBed.inject(TreinadorMockDb);
        db.latenciaMs = 0;
        if (comum) db.logado = { id: OUTRO_TREINADOR_ID, admin: false };
      },
    });
  }

  const linhaDe = (nome: string) =>
    screen.getByRole('link', { name: nome }).closest('tr') as HTMLElement;

  describe('treinador comum', () => {
    beforeEach(() => (comum = true));

    it('vê todos os alunos com o responsável e só importa os dele', async () => {
      await renderizar(AlunosPage);
      await screen.findByRole('table', { name: 'Alunos' });
      expect(within(linhaDe('Bruna Exemplo')).getByText('Outro Treinador')).toBeInTheDocument();
      expect(within(linhaDe('Bruna Exemplo')).getByRole('link', { name: /Importar/ })).toBeTruthy();
      expect(within(linhaDe('Aluno Demo')).getByText('Treinador Demo')).toBeInTheDocument();
      expect(within(linhaDe('Aluno Demo')).queryByRole('link', { name: /Importar/ })).toBeNull();
      expect(within(linhaDe('Aluno Demo')).getByText('Só leitura')).toBeInTheDocument();

      await userEvent.selectOptions(screen.getByLabelText('Responsável'), 'meus');
      expect(await screen.findByRole('link', { name: 'Bruna Exemplo' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Aluno Demo' })).toBeNull();
    });

    it('aluno de outro treinador abre só para leitura', async () => {
      await renderizar(AlunoDetalhePage, { alunoId: 'aluno-demo' });
      expect(await screen.findByRole('heading', { name: 'Aluno Demo', level: 1 })).toBeTruthy();
      expect(screen.getByRole('note')).toHaveTextContent(/Só leitura.*Treinador Demo/);
      expect(screen.queryByRole('button', { name: /Editar dados/ })).toBeNull();
      expect(screen.queryByRole('button', { name: /Desativar/ })).toBeNull();
      expect(screen.queryByRole('link', { name: /Importar planilha/ })).toBeNull();
      expect(screen.getByRole('link', { name: /Evolução e histórico/ })).toBeInTheDocument();
    });

    it('semana de aluno de outro treinador: sem publicar, ajustar nem comentar', async () => {
      await renderizar(SemanaPage, { alunoId: 'aluno-demo', semanaId: 'semana-demo-4' });
      await screen.findByRole('table', { name: 'Exercícios do dia 1' });
      expect(await screen.findByRole('note')).toHaveTextContent('Só leitura');
      expect(screen.queryByRole('button', { name: /Publicar semana/ })).toBeNull();
      expect(screen.queryByRole('button', { name: /^Ajustar/ })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Adicionar exercício' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Salvar comentário' })).toBeNull();
    });

    it('o aluno dele continua editável', async () => {
      await renderizar(AlunoDetalhePage, { alunoId: 'aluna-sem-feedback' });
      expect(await screen.findByRole('button', { name: /Editar dados/ })).toBeInTheDocument();
      expect(screen.queryByRole('note')).toBeNull();
    });
  });

  describe('treinador mestre', () => {
    beforeEach(() => (comum = false));

    it('escolhe o responsável ao cadastrar um aluno', async () => {
      await renderizar(AlunosPage);
      const db = TestBed.inject(TreinadorMockDb);
      await screen.findByRole('table', { name: 'Alunos' });
      await userEvent.click(screen.getAllByRole('button', { name: /Novo aluno/ })[0]);
      await userEvent.type(await screen.findByLabelText(/^Nome/), 'Carla Teste');
      await userEvent.type(screen.getByLabelText(/E-mail Google/), 'carla@exemplo.test');
      await userEvent.click(screen.getByRole('combobox', { name: 'Treinador responsável' }));
      await userEvent.click(await screen.findByRole('option', { name: 'Outro Treinador' }));
      await userEvent.click(screen.getByRole('button', { name: 'Cadastrar aluno' }));
      expect(await screen.findByRole('link', { name: 'Carla Teste' })).toBeInTheDocument();
      expect(db.alunos.find((a) => a.nome === 'Carla Teste')?.treinadorId).toBe(OUTRO_TREINADOR_ID);
      expect(within(linhaDe('Carla Teste')).getByText('Outro Treinador')).toBeInTheDocument();
    });

    it('gerencia a lista de treinadores', async () => {
      await renderizar(TreinadoresPage);
      const tabela = await screen.findByRole('table', { name: 'Treinadores' });
      expect(within(tabela).getByText('Treinador Demo (você)')).toBeInTheDocument();
      expect(within(tabela).getByText('Treinador mestre')).toBeInTheDocument();
      // Não remove a si mesmo.
      expect(screen.queryByRole('button', { name: 'Remover Treinador Demo' })).toBeNull();

      await userEvent.click(screen.getByRole('button', { name: /Novo treinador/ }));
      await userEvent.type(await screen.findByLabelText(/E-mail Google/), 'Nova@Exemplo.test');
      await userEvent.type(screen.getByLabelText(/^Nome/), 'Nova Treinadora');
      await userEvent.click(screen.getByRole('button', { name: 'Adicionar treinador' }));
      expect(await screen.findByText('Treinador adicionado.')).toBeInTheDocument();
      expect(await screen.findByText('nova@exemplo.test')).toBeInTheDocument();
      expect(screen.getByText('Ainda não entrou')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Remover Nova Treinadora' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Remover' }));
      expect(await screen.findByText('Treinador removido.')).toBeInTheDocument();
      await vi.waitFor(() => expect(screen.queryByText('nova@exemplo.test')).toBeNull());

      // Com aluno (Bruna), não remove.
      await userEvent.click(screen.getByRole('button', { name: 'Remover Outro Treinador' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Remover' }));
      expect(await screen.findByText(/ainda é responsável por alunos/)).toBeInTheDocument();
    });

    it('não tira o próprio acesso de mestre', async () => {
      await renderizar(TreinadoresPage);
      await screen.findByRole('table', { name: 'Treinadores' });
      await userEvent.click(screen.getAllByRole('button', { name: /Editar/ })[0]);
      await userEvent.click(await screen.findByRole('checkbox', { name: /Treinador mestre/ }));
      await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
      expect(await screen.findByText(/não pode remover a si mesmo/)).toBeInTheDocument();
    });
  });
});

describe('TreinadoresSupabaseRepository', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('lista, salva e remove pelas funções do banco, com erros em português', async () => {
    const s = provideSupabaseFake();
    TestBed.configureTestingModule({ providers: [s.provider] });
    const repo = TestBed.inject(TreinadoresRepository);
    s.fake.responder('rpc:listar_treinadores', {
      data: [
        { email: 'a@x.test', nome: 'Ana', admin: true, perfil_id: 'p1', alunos: 3 },
        { email: 'b@x.test', nome: 'b@x.test', admin: false, perfil_id: null, alunos: null },
      ],
    });
    expect(await repo.listar()).toEqual([
      { email: 'a@x.test', nome: 'Ana', admin: true, perfilId: 'p1', alunos: 3 },
      { email: 'b@x.test', nome: 'b@x.test', admin: false, perfilId: null, alunos: 0 },
    ]);

    await repo.salvar({ email: ' Novo@X.test ', nome: ' ', admin: false });
    expect(s.fake.ultima('rpc:salvar_treinador')?.metodos[0]).toEqual([
      'rpc',
      [{ p_email: 'novo@x.test', p_nome: undefined, p_admin: false }],
    ]);

    s.fake.responder('rpc:remover_treinador', {
      error: { code: 'P0001', hint: 'TREINADOR_COM_ALUNOS' },
    });
    await expect(repo.remover('b@x.test')).rejects.toMatchObject({
      userMessage: expect.stringMatching(/responsável por alunos/),
    });
    s.fake.responder('rpc:salvar_treinador', { error: { code: 'P0001', hint: 'ULTIMO_ADMIN' } });
    await expect(
      repo.salvar({ email: 'a@x.test', nome: null, admin: false }),
    ).rejects.toMatchObject({ userMessage: expect.stringMatching(/a si mesmo/) });
    s.fake.responder('rpc:listar_treinadores', { error: { code: '42501' } });
    await expect(repo.listar()).rejects.toEqual({ code: '42501' });
  });
});

describe('PERFIS_MOCK', () => {
  it('o treinador da demonstração é mestre e também aluno', () => {
    expect(PERFIS_MOCK.treinador).toMatchObject({ admin: true, alunoId: 'mock-aluno' });
  });
});
