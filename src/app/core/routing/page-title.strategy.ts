import { Injectable, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const NOME_MARCA = 'Ludus Actius';

/**
 * Usa o `title` da rota como título da tela (cabeçalho dos layouts)
 * e como título da aba ("Início · Ludus Actius").
 */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly _titulo = signal('');

  /** Título da tela atual, sem a marca. */
  readonly titulo = this._titulo.asReadonly();

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const titulo = this.buildTitle(snapshot) ?? '';
    this._titulo.set(titulo);
    this.title.setTitle(titulo ? `${titulo} · ${NOME_MARCA}` : NOME_MARCA);
  }
}
