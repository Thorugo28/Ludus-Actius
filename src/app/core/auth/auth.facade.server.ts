import { Injectable } from '@angular/core';
import { AuthFacade } from './auth.facade';

/**
 * Fachada da pré-renderização no build (`app.config.server.ts`): ninguém logado e nada de
 * Supabase. As páginas pré-renderizadas saem como as vê um visitante (botão "Entrar").
 */
@Injectable()
export class AuthFacadeServidor extends AuthFacade {
  readonly demo = false;

  async init(): Promise<void> {
    this._carregando.set(false);
  }

  entrarComGoogle(): Promise<void> {
    return Promise.reject(new Error('Login indisponível na pré-renderização.'));
  }

  entrarComoMock(): Promise<void> {
    return Promise.reject(new Error('Login indisponível na pré-renderização.'));
  }

  async sair(): Promise<void> {
    // Nada a fazer: não há sessão no servidor.
  }
}
