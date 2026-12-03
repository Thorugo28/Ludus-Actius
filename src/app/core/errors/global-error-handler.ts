import { ErrorHandler, Injectable, Injector, inject } from '@angular/core';
import { ErrorAdapter } from './error-adapter';

/**
 * Captura o que escapou: loga a mensagem técnica e mostra um toast genérico em pt-BR.
 * O ToastService (e o snackbar do Material) é carregado sob demanda para não pesar
 * no bundle inicial.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly injector = inject(Injector);

  handleError(erro: unknown): void {
    const appError = ErrorAdapter.adapt(erro);
    console.error(`[${appError.code}] ${appError.technicalMessage}`, erro);
    void this.avisar(appError.userMessage);
  }

  private async avisar(mensagem: string): Promise<void> {
    try {
      const { ToastService } = await import('../overlay/toast.service');
      this.injector.get(ToastService).erro(mensagem);
    } catch (falha) {
      console.error('Não foi possível mostrar o aviso de erro.', falha);
    }
  }
}
