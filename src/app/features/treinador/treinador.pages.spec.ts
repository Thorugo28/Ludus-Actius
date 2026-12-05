import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DEFAULT_OPTIONS } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { PlanilhaBruta } from '@features/planilha/planilha.types';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import {
  abaInformacoesFx,
  abaSemanalFx,
  exercicioFx,
  planilhaFx,
  semanaPadraoFx,
} from '@testing/factories/planilha-v2.factory';
import { Workbook } from 'exceljs';
import { AlunoDetalhePage } from './aluno-detalhe/aluno-detalhe.page';
import { AlunosPage } from './alunos/alunos.page';
import { ImportacaoRepository } from './data/importacao.repository';
import { RelatorioImportacao } from './data/importacao.types';
import {
  TreinadorMockDb,
  provideDadosTreinadorDemo,
} from './data/mock/repositorios-treinador-mock';
import { ExportarPage } from './exportar/exportar.page';
import { ImportarPage } from './importar/importar.page';
import { SemanaPage } from './semana/semana.page';

/** Gera um .xlsx de verdade a partir das abas da fábrica (passa pelo ExcelJS, como no navegador). */
async function arquivoXlsx(planilha: PlanilhaBruta, nome = 'planilha.xlsx'): Promise<File> {
  const livro = new Workbook();
  for (const aba of planilha.abas) {
    const ws = livro.addWorksheet(aba.nome);
    for (const [end, v] of Object.entries(aba.celulas)) {
      ws.getCell(end).value =
        typeof v === 'object' ? new Date(`${v.data}T00:00:00Z`) : (v as string | number | boolean);
    }
  }
  const buffer = await livro.xlsx.writeBuffer();
  return new File([buffer as ArrayBuffer], nome, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function planilhaDuasSemanas(nome = 'Aluno Demo'): PlanilhaBruta {
  const comHistorico = semanaPadraoFx();
  comHistorico[0] = {
    exercicios: [exercicioFx({ rpe: { data: '2026-07-06' }, feitas: [[100, 5]] })],
    feedbackTexto: 'Boa sessão',
  };
  return planilhaFx([
    abaSemanalFx('Planilha 1', comHistorico, { nome, objetivos: 'Total de 500 kg' }),
    abaSemanalFx('Planilha 2', semanaPadraoFx(), { nome }),
    abaSemanalFx(
      'Planilha 3',
      Array.from({ length: 7 }, () => ({ exercicios: [] })),
      { nome },
    ),
    abaInformacoesFx('1- Respeite o RPE.'),
  ]);
}

async function renderImportar(alunoId = 'aluno-demo') {
  const r = await render(ImportarPage, {
    providers: [provideRouter([])],
    inputs: { alunoId },
    configureTestBed: () => {
      TestBed.inject(TreinadorMockDb).latenciaMs = 0;
    },
  });
  await screen.findByText('Escolha o arquivo');
  return r;
}

async function enviar(arquivo: File) {
  await userEvent.upload(screen.getByLabelText('Arquivo da planilha (.xlsx)'), arquivo);
}

describe('páginas do treinador', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideDadosTreinadorDemo(),
        // Sem devolver o foco ao fechar: no jsdom o foco dispara detectChanges dentro do tick.
        {
          provide: MAT_DIALOG_DEFAULT_OPTIONS,
          useValue: { autoFocus: false, restoreFocus: false },
        },
      ],
    });
  });

  describe('ImportarPage', () => {
    it('lê a planilha, mostra a prévia e importa', async () => {
      await renderImportar();
      expect(screen.getByText('Aluno Demo')).toBeInTheDocument();

      await enviar(await arquivoXlsx(planilhaDuasSemanas()));
      const tabela = await screen.findByRole('table', { name: 'Semanas da planilha' });
      const linhas = within(tabela).getAllByRole('row').slice(1);
      expect(linhas).toHaveLength(3);
      expect(await within(linhas[0]).findByText('Nova')).toBeInTheDocument();
      expect(within(linhas[0]).getByText(/6 exercícios novos/)).toBeInTheDocument();
      expect(within(linhas[2]).getByText('Aba em branco')).toBeInTheDocument();
      expect(within(linhas[2]).getByText('Não será importada')).toBeInTheDocument();
      expect(screen.getByLabelText('Gravar as semanas no ciclo')).toHaveValue('ciclo-demo');
      expect(screen.getByText(/1 aviso da leitura/)).toBeInTheDocument();

      // Tira a semana 2 e cria um ciclo novo.
      await userEvent.click(screen.getByRole('checkbox', { name: 'Importar semana 2' }));
      await userEvent.selectOptions(screen.getByLabelText('Gravar as semanas no ciclo'), 'novo');
      await userEvent.click(screen.getByRole('checkbox', { name: /Atualizar as recomendações/ }));
      const botao = await screen.findByRole('button', { name: 'Importar 1 semana' });
      await vi.waitFor(() => expect(botao).toBeEnabled());
      await userEvent.click(botao);

      expect(await screen.findByText('Planilha importada')).toBeInTheDocument();
      expect(screen.getByText('Publicada agora')).toBeInTheDocument();
      expect(screen.getByText('Recomendações gerais atualizadas.')).toBeInTheDocument();
      expect(TestBed.inject(TreinadorMockDb).ciclos.get('aluno-demo')).toHaveLength(2);

      await userEvent.click(screen.getByRole('button', { name: 'Importar outra planilha' }));
      expect(await screen.findByText('Escolha o arquivo')).toBeInTheDocument();
    });

    it('arquivo que não é .xlsx', async () => {
      await renderImportar();
      await userEvent.upload(
        screen.getByLabelText('Arquivo da planilha (.xlsx)'),
        new File(['a;b'], 'planilha.csv', { type: 'text/csv' }),
        { applyAccept: false },
      );
      expect(await screen.findByRole('alert')).toHaveTextContent('precisa ser .xlsx');
    });

    it('layout diferente aponta a célula', async () => {
      await renderImportar();
      await enviar(
        await arquivoXlsx(
          planilhaFx([abaSemanalFx('Planilha 1', semanaPadraoFx(), { titulo: 'Outra coisa' })]),
        ),
      );
      expect(await screen.findByRole('alert')).toHaveTextContent('aba "Planilha 1", célula C2');
    });

    it('avisa quando o nome da planilha é de outro aluno e quando o aluno está desativado', async () => {
      await renderImportar('aluno-inativo');
      await enviar(await arquivoXlsx(planilhaDuasSemanas('Fulano de Tal')));
      expect(await screen.findByText(/A planilha é de "Fulano de Tal"/)).toBeInTheDocument();
      expect(screen.getByText(/Aluno desativado/)).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Publicar semana 1' })).toBeDisabled();
      // Sem ciclo anterior: começa em "Novo ciclo".
      expect(screen.getByLabelText('Gravar as semanas no ciclo')).toHaveValue('novo');
    });

    it('conflitos exigem confirmação; erro ao aplicar aparece', async () => {
      const previa: RelatorioImportacao = {
        simulacao: true,
        cicloCriado: false,
        semanas: [],
        conflitos: [
          {
            semana: 1,
            dia: 1,
            posicao: 1,
            tipo: 'trocou_exercicio',
            nomePortal: 'Agachamento',
            nomePlanilha: 'Terra',
            seriesRegistradas: 3,
          },
          {
            semana: 1,
            dia: 2,
            posicao: 4,
            tipo: 'sumiu',
            nomePortal: 'Remada',
            nomePlanilha: null,
            seriesRegistradas: 1,
          },
        ],
        divergencias: [
          {
            semana: 1,
            dia: 1,
            posicao: 2,
            exercicio: 'Supino',
            serie: 1,
            portal: '90 × 5',
            planilha: '95 × 5',
          },
        ],
        avisos: ['Aviso do banco'],
        recomendacoesAtualizadas: false,
        precisaConfirmar: true,
      };
      const aplicar = vi.fn().mockRejectedValue({ code: '42501', message: 'x' });
      TestBed.overrideProvider(ImportacaoRepository, {
        useValue: {
          buscarAluno: async () => ({
            id: 'a',
            nome: 'Aluno Demo',
            email: 'a@x',
            categoria: null,
            ativo: true,
          }),
          listarCiclos: async () => [],
          simular: async () => previa,
          aplicar,
        },
      });
      await renderImportar('a');
      await enviar(await arquivoXlsx(planilhaDuasSemanas()));

      expect(await screen.findByText('Exercícios que o aluno já registrou')).toBeInTheDocument();
      expect(screen.getByText(/não está mais na planilha/)).toBeInTheDocument();
      expect(screen.getByText(/1 série diferente/)).toBeInTheDocument();
      expect(screen.getByText('Aviso do banco')).toBeInTheDocument();
      const botao = screen.getByRole('button', { name: 'Importar 2 semanas' });
      expect(botao).toBeDisabled();
      await userEvent.click(screen.getByRole('checkbox', { name: /Entendi/ }));
      expect(botao).toBeEnabled();
      await userEvent.click(botao);
      expect(await screen.findByText(/Acesso não permitido/)).toBeInTheDocument();
      expect(aplicar).toHaveBeenCalledWith(expect.objectContaining({ alunoId: 'a' }), true);
    });

    it('erro ao carregar o aluno mostra "Tentar de novo"', async () => {
      await render(ImportarPage, {
        providers: [provideRouter([])],
        inputs: { alunoId: 'nao-existe' },
      });
      expect(await screen.findByText('Aluno não encontrado')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    });
  });

  describe('AlunosPage', () => {
    async function renderAlunos() {
      await render(AlunosPage, {
        providers: [provideRouter([])],
        configureTestBed: () => {
          TestBed.inject(TreinadorMockDb).latenciaMs = 0;
        },
      });
      await screen.findByRole('table', { name: 'Alunos' });
    }
    const linhaDe = (nome: string) =>
      screen.getByRole('link', { name: nome }).closest('tr') as HTMLElement;

    it('lista os ativos com alertas e esconde os desativados', async () => {
      await renderAlunos();
      expect(within(linhaDe('Aluno Demo')).getByText('Incômodo')).toBeInTheDocument();
      expect(
        within(linhaDe('Bruna Exemplo')).getByText('3 semanas sem feedback'),
      ).toBeInTheDocument();
      expect(within(linhaDe('Aluna Nova')).getByText('Nenhum ainda')).toBeInTheDocument();
      expect(screen.queryByText('Aluno Inativo')).not.toBeInTheDocument();
      expect(within(linhaDe('Aluno Demo')).getByRole('link', { name: 'Semana 3' })).toHaveAttribute(
        'href',
        '/painel/alunos/aluno-demo/semanas/semana-demo-3',
      );
    });

    it('filtra por situação e busca', async () => {
      await renderAlunos();
      await userEvent.selectOptions(screen.getByLabelText('Situação'), 'todos');
      const linha = linhaDe('Aluno Inativo');
      expect(within(linha).getByText('Desativado')).toBeInTheDocument();
      expect(within(linha).getByRole('link', { name: /Importar/ })).toHaveAttribute(
        'href',
        '/painel/alunos/aluno-inativo/importar',
      );
      await userEvent.type(screen.getByLabelText('Buscar'), 'bruna');
      expect(await screen.findByRole('link', { name: 'Bruna Exemplo' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Aluno Demo' })).not.toBeInTheDocument();
      await userEvent.clear(screen.getByLabelText('Buscar'));
      await userEvent.type(screen.getByLabelText('Buscar'), 'zzz');
      expect(await screen.findByText('Nenhum aluno encontrado')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
      expect(await screen.findByRole('link', { name: 'Aluno Demo' })).toBeInTheDocument();
    });

    it('convida um aluno novo e recusa e-mail repetido', async () => {
      await renderAlunos();
      await userEvent.click(screen.getAllByRole('button', { name: /Novo aluno/ })[0]);
      await userEvent.type(await screen.findByLabelText(/^Nome/), 'Carla Teste');
      await userEvent.type(screen.getByLabelText(/E-mail Google/), 'aluno@exemplo.test');
      await userEvent.click(screen.getByRole('button', { name: /Convidar|Salvar|Cadastrar/ }));
      expect(await screen.findByText(/já está cadastrado|já existe|repetido/i)).toBeInTheDocument();
      await userEvent.clear(screen.getByLabelText(/E-mail Google/));
      await userEvent.type(screen.getByLabelText(/E-mail Google/), 'carla@exemplo.test');
      await userEvent.click(screen.getByRole('button', { name: /Convidar|Salvar|Cadastrar/ }));
      expect(await screen.findByRole('link', { name: 'Carla Teste' })).toBeInTheDocument();
    });

    it('sem alunos e com erro', async () => {
      TestBed.overrideProvider((await import('./data/alunos.repository')).AlunosRepository, {
        useValue: {
          listar: vi
            .fn()
            .mockResolvedValueOnce([])
            .mockRejectedValueOnce(new TypeError('Failed to fetch')),
        },
      });
      await render(AlunosPage, { providers: [provideRouter([])] });
      expect(await screen.findByText('Nenhum aluno cadastrado')).toBeInTheDocument();
    });
  });

  describe('AlunoDetalhePage', () => {
    async function renderAluno(alunoId: string) {
      await render(AlunoDetalhePage, {
        providers: [provideRouter([])],
        inputs: { alunoId },
        configureTestBed: () => {
          TestBed.inject(TreinadorMockDb).latenciaMs = 0;
        },
      });
    }

    it('mostra dados, alertas, semanas e feedbacks', async () => {
      await renderAluno('aluno-demo');
      expect(
        await screen.findByRole('heading', { name: 'Aluno Demo', level: 1 }),
      ).toBeInTheDocument();
      expect(screen.getByText(/Relatou incômodo/)).toBeInTheDocument();
      expect(screen.getByText('Base de força · bloco 2')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Semana 4/ })).toHaveAttribute(
        'href',
        '/painel/alunos/aluno-demo/semanas/semana-demo-4',
      );
      expect(screen.getByRole('link', { name: /Exportar ciclo/ })).toHaveAttribute(
        'href',
        expect.stringContaining('/painel/exportar?aluno=aluno-demo&ciclo=ciclo-demo'),
      );
      expect(screen.getByRole('heading', { name: 'Últimos feedbacks' })).toBeInTheDocument();
    });

    it('desativa e reativa com confirmação', async () => {
      await renderAluno('aluno-demo');
      await userEvent.click(await screen.findByRole('button', { name: /Desativar/ }));
      await userEvent.click(await screen.findByRole('button', { name: 'Desativar' }));
      expect(await screen.findByRole('button', { name: /Reativar/ })).toBeInTheDocument();
      expect(screen.getAllByText('Desativado').length).toBeGreaterThan(0);
      await userEvent.click(screen.getByRole('button', { name: /Reativar/ }));
      await userEvent.click(await screen.findByRole('button', { name: 'Reativar' }));
      expect(await screen.findByRole('button', { name: /Desativar/ })).toBeInTheDocument();
    });

    it('convite pendente e aluno inexistente', async () => {
      await renderAluno('aluno-novo');
      expect(await screen.findByText(/Ainda não entrou/)).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /Copiar mensagem de convite/ }),
      ).toBeInTheDocument();
    });

    it('aluno inexistente mostra erro', async () => {
      await renderAluno('nao-existe');
      expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    });
  });

  describe('SemanaPage', () => {
    async function renderSemana(semanaId: string) {
      await render(SemanaPage, {
        providers: [provideRouter([])],
        inputs: { alunoId: 'aluno-demo', semanaId },
        configureTestBed: () => {
          TestBed.inject(TreinadorMockDb).latenciaMs = 0;
        },
      });
      await screen.findByRole('table', { name: 'Exercícios do dia 1' });
    }

    it('mostra prescrição e registro, salva comentário', async () => {
      await renderSemana('semana-demo-2');
      expect(screen.getByRole('table', { name: 'Exercícios do dia 1' })).toBeInTheDocument();
      expect(screen.getAllByText(/Agachamento pausado/).length).toBeGreaterThan(0);
      const textareas = screen.getAllByLabelText('Comentário do treinador');
      await userEvent.clear(textareas[0]);
      await userEvent.type(textareas[0], 'Capricha na descida');
      const salvar = screen.getAllByRole('button', { name: 'Salvar comentário' })[0];
      expect(salvar).toBeEnabled();
      await userEvent.click(salvar);
      expect(await screen.findByText('Comentário salvo.')).toBeInTheDocument();
    });

    it('ajusta a prescrição pelo diálogo', async () => {
      await renderSemana('semana-demo-4');
      await userEvent.click(screen.getAllByRole('button', { name: 'Ajustar Agachamento' })[0]);
      const carga = await screen.findByLabelText('Peso');
      await userEvent.clear(carga);
      await userEvent.type(carga, '160');
      await userEvent.click(screen.getByRole('button', { name: 'Salvar ajuste' }));
      expect(await screen.findByText('Prescrição ajustada.')).toBeInTheDocument();
      const tabela = await screen.findByRole('table', { name: 'Exercícios do dia 1' });
      expect(await within(tabela).findByText(/160/)).toBeInTheDocument();
    });

    it('publica o rascunho e volta para rascunho', async () => {
      await renderSemana('semana-demo-4');
      expect(screen.getByText('Rascunho: o aluno não vê')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /Publicar semana/ }));
      await userEvent.click(await screen.findByRole('button', { name: 'Publicar' }));
      expect(await screen.findByText(/Publicada em/)).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /Voltar para rascunho/ }));
      await userEvent.click(await screen.findByRole('button', { name: 'Voltar para rascunho' }));
      expect(await screen.findByText('Rascunho: o aluno não vê')).toBeInTheDocument();
    });

    it('adiciona e remove exercício só em dia não concluído', async () => {
      await renderSemana('semana-demo-3');
      // Dia 1 já tem feedback (concluído): sem adicionar nem remover.
      const dia1 = screen
        .getByRole('heading', { name: 'Dia 1' })
        .closest('la-surface') as HTMLElement;
      expect(within(dia1).queryByRole('button', { name: 'Adicionar exercício' })).toBeNull();
      expect(within(dia1).queryByRole('button', { name: /^Remover/ })).toBeNull();

      const dia3 = screen
        .getByRole('heading', { name: 'Dia 3' })
        .closest('la-surface') as HTMLElement;
      // Exercício já registrado não tem remover; o sem registro tem.
      expect(
        within(dia3).queryByRole('button', { name: 'Remover Swing com kettlebell' }),
      ).not.toBeNull();
      await userEvent.click(within(dia3).getByRole('button', { name: 'Adicionar exercício' }));
      await userEvent.type(await screen.findByLabelText('Exercício'), 'Prancha');
      await userEvent.type(screen.getByLabelText('Séries'), '3');
      await userEvent.click(screen.getByRole('button', { name: 'Adicionar exercício' }));
      expect(await screen.findByText('Exercício adicionado.')).toBeInTheDocument();
      expect(await within(dia3).findByText(/Prancha/)).toBeInTheDocument();

      await userEvent.click(within(dia3).getByRole('button', { name: 'Remover Prancha' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Remover' }));
      expect(await screen.findByText('Exercício removido.')).toBeInTheDocument();
      await vi.waitFor(() => expect(within(dia3).queryByText(/Prancha/)).toBeNull());
    });

    it('semana inexistente mostra erro', async () => {
      await render(SemanaPage, {
        providers: [provideRouter([])],
        inputs: { alunoId: 'aluno-demo', semanaId: 'nao-existe' },
      });
      expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    });
  });

  describe('ExportarPage', () => {
    it('escolhe aluno e semanas e baixa o .xlsx', async () => {
      const criar = vi.fn(() => 'blob:x');
      const revogar = vi.fn();
      vi.stubGlobal(
        'URL',
        Object.assign(URL, { createObjectURL: criar, revokeObjectURL: revogar }),
      );
      const clique = vi
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(() => undefined);
      await render(ExportarPage, {
        providers: [provideRouter([])],
        configureTestBed: () => {
          TestBed.inject(TreinadorMockDb).latenciaMs = 0;
        },
      });
      await userEvent.selectOptions(await screen.findByLabelText('Aluno'), 'aluno-demo');
      expect(await screen.findByLabelText('Ciclo')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Desmarcar' }));
      const baixar = screen.getByRole('button', { name: /Baixar \.xlsx/ });
      expect(baixar).toBeDisabled();
      await userEvent.click(screen.getByRole('checkbox', { name: /Semana 3/ }));
      expect(baixar).toHaveTextContent('1 semana');
      await userEvent.click(baixar);
      expect(await screen.findByText('Planilha gerada', {}, { timeout: 5000 })).toBeInTheDocument();
      expect(criar).toHaveBeenCalled();
      expect(clique).toHaveBeenCalled();
      clique.mockRestore();
      vi.unstubAllGlobals();
    });

    it('aluno sem semanas sugere importar', async () => {
      await render(ExportarPage, {
        providers: [provideRouter([])],
        configureTestBed: () => {
          TestBed.inject(TreinadorMockDb).latenciaMs = 0;
        },
      });
      await userEvent.selectOptions(await screen.findByLabelText('Aluno'), 'aluno-novo');
      expect(
        await screen.findByText('Este aluno ainda não tem semanas no portal.'),
      ).toBeInTheDocument();
    });
  });
});
