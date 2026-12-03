import { TestBed } from '@angular/core/testing';
import { ToastService } from '../overlay/toast.service';
import { GlobalErrorHandler } from './global-error-handler';

describe('GlobalErrorHandler', () => {
  it('loga a mensagem técnica e mostra um toast em pt-BR', async () => {
    const toast = { erro: vi.fn() };
    TestBed.configureTestingModule({
      providers: [GlobalErrorHandler, { provide: ToastService, useValue: toast }],
    });
    const console = vi.spyOn(globalThis.console, 'error').mockImplementation(() => undefined);

    TestBed.inject(GlobalErrorHandler).handleError({ code: '42501', message: 'rls' });

    await vi.waitFor(() => expect(toast.erro).toHaveBeenCalled());
    expect(toast.erro).toHaveBeenCalledWith('Você não tem permissão para fazer isso.');
    expect(console.mock.calls[0][0]).toBe('[SEM_PERMISSAO] rls');
    console.mockRestore();
  });
});
