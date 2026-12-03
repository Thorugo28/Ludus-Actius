import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

export type ToastTipo = 'sucesso' | 'info' | 'erro';

const DURACAO_MS: Record<ToastTipo, number> = { sucesso: 3000, info: 4000, erro: 6000 };

/** Confirmações leves ("Feedback enviado"). Erros graves vão para o ModalService. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly snackBar = inject(MatSnackBar);

  mostrar(mensagem: string, tipo: ToastTipo = 'info', acao?: string): void {
    this.snackBar.open(mensagem, acao ?? (tipo === 'erro' ? 'Fechar' : undefined), {
      duration: DURACAO_MS[tipo],
      panelClass: `la-toast-${tipo}`,
      politeness: tipo === 'erro' ? 'assertive' : 'polite',
    });
  }

  sucesso(mensagem: string): void {
    this.mostrar(mensagem, 'sucesso');
  }

  info(mensagem: string): void {
    this.mostrar(mensagem, 'info');
  }

  erro(mensagem: string): void {
    this.mostrar(mensagem, 'erro');
  }
}
