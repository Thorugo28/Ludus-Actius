import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { AccessDeniedComponent } from './access-denied/access-denied.component';
import { AuthLoadingComponent } from './auth-loading/auth-loading.component';
import { EmptyStateComponent } from './empty-state/empty-state.component';
import { ErrorRetryComponent } from './error-retry/error-retry.component';
import { NotFoundComponent } from './not-found/not-found.component';
import { WipComponent } from './wip/wip.component';

describe('WipComponent', () => {
  it('mostra título, descrição e etapa', async () => {
    await render(WipComponent, { inputs: { titulo: 'Histórico', descricao: 'Séries.', etapa: 6 } });
    expect(screen.getByRole('heading', { name: 'Histórico' })).toBeInTheDocument();
    expect(screen.getByText('Séries.')).toBeInTheDocument();
    expect(screen.getByText('Prevista para a etapa 6 do roadmap.')).toBeInTheDocument();
  });

  it('sem etapa não mostra o aviso', async () => {
    await render(WipComponent, { inputs: { titulo: 'X' } });
    expect(screen.getByText('Esta tela ainda está em construção.')).toBeInTheDocument();
    expect(screen.queryByText(/Prevista/)).toBeNull();
  });
});

describe('NotFoundComponent', () => {
  it('oferece voltar ao início', async () => {
    await render(NotFoundComponent, { providers: [provideRouter([])] });
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir para o início' })).toHaveAttribute('href', '/');
  });
});

describe('AuthLoadingComponent', () => {
  it('anuncia o carregamento', async () => {
    await render(AuthLoadingComponent);
    expect(screen.getByRole('status')).toHaveTextContent('Entrando…');
  });
});

describe('AccessDeniedComponent', () => {
  it('emite trocarConta', async () => {
    const trocarConta = vi.fn();
    await render(AccessDeniedComponent, { on: { trocarConta } });
    await userEvent.click(screen.getByRole('button', { name: 'Entrar com outra conta' }));
    expect(trocarConta).toHaveBeenCalled();
  });
});

describe('ErrorRetryComponent', () => {
  it('mostra a mensagem do AppError e emite tentarDeNovo', async () => {
    const tentarDeNovo = vi.fn();
    await render(ErrorRetryComponent, {
      inputs: { erro: ErrorAdapter.deCodigo('SEM_CONEXAO') },
      on: { tentarDeNovo },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Confira sua internet');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(tentarDeNovo).toHaveBeenCalled();
  });
});

describe('EmptyStateComponent', () => {
  it('mostra título e mensagem', async () => {
    await render(EmptyStateComponent, {
      inputs: { titulo: 'Nenhuma semana publicada ainda', mensagem: 'Volte mais tarde.' },
    });
    expect(
      screen.getByRole('heading', { name: 'Nenhuma semana publicada ainda' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Volte mais tarde.')).toBeInTheDocument();
  });

  it('sem mensagem mostra só o título', async () => {
    const { container } = await render(EmptyStateComponent, { inputs: { titulo: 'Vazio' } });
    expect(container.querySelector('.mensagem')).toBeNull();
  });
});
