import { BreakpointObserver } from '@angular/cdk/layout';
import { ComponentType } from '@angular/cdk/portal';
import { Injectable, inject } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { MensagemDialogComponent, MensagemDialogData } from './mensagem-dialog.component';

export type ModalTamanho = 'sm' | 'md' | 'lg' | 'fullscreen';

const LARGURAS: Record<Exclude<ModalTamanho, 'fullscreen'>, string> = {
  sm: '420px',
  md: '500px',
  lg: '800px',
};

/** Abaixo disso, diálogos md+ ocupam a tela inteira (03-design-system §7.4). */
const CELULAR = '(max-width: 37.4375em)';

export interface ConfirmarOpcoes {
  titulo: string;
  pergunta: string;
  tipo?: 'perigo' | 'padrao';
  textoConfirmar?: string;
  textoCancelar?: string;
}

@Injectable({ providedIn: 'root' })
export class ModalService {
  private readonly dialog = inject(MatDialog);
  private readonly breakpoints = inject(BreakpointObserver);

  /** Abre qualquer componente como diálogo, no tamanho padrão do design system. */
  abrir<C, D = unknown, R = unknown>(
    componente: ComponentType<C>,
    tamanho: ModalTamanho = 'md',
    config: MatDialogConfig<D> = {},
  ): MatDialogRef<C, R> {
    return this.dialog.open<C, D, R>(componente, { ...this.dimensoes(tamanho), ...config });
  }

  abrirErro(mensagem: string, titulo = 'Algo deu errado'): Promise<void> {
    return this.abrirMensagem({ tipo: 'erro', titulo, mensagem }).then(() => undefined);
  }

  abrirSucesso(mensagem: string, titulo = 'Pronto'): Promise<void> {
    return this.abrirMensagem({ tipo: 'sucesso', titulo, mensagem }).then(() => undefined);
  }

  /** Resolve `true` só se a pessoa confirmar; fechar ou cancelar dá `false`. */
  confirmar(opcoes: ConfirmarOpcoes): Promise<boolean> {
    return this.abrirMensagem({
      tipo: opcoes.tipo === 'perigo' ? 'perigo' : 'confirmacao',
      titulo: opcoes.titulo,
      mensagem: opcoes.pergunta,
      textoConfirmar: opcoes.textoConfirmar,
      textoCancelar: opcoes.textoCancelar,
    });
  }

  private async abrirMensagem(data: MensagemDialogData): Promise<boolean> {
    const ref = this.abrir<MensagemDialogComponent, MensagemDialogData, boolean>(
      MensagemDialogComponent,
      'sm',
      { data, autoFocus: 'dialog' },
    );
    return (await firstValueFrom(ref.afterClosed())) === true;
  }

  private dimensoes(tamanho: ModalTamanho): MatDialogConfig {
    const celular = this.breakpoints.isMatched(CELULAR);
    if (tamanho === 'fullscreen' || (celular && tamanho !== 'sm')) {
      return { width: '100vw', height: '100dvh', maxWidth: '100vw', maxHeight: '100dvh' };
    }
    return { width: LARGURAS[tamanho], maxWidth: 'calc(100vw - 32px)' };
  }
}
