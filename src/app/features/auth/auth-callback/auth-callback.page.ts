import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { areaDoPapel } from '@core/auth/auth.guards';
import { destinoSeguro, ROTAS } from '@core/routing/route-paths';
import { AuthLoadingComponent } from '@shared/ui/feedbacks/auth-loading/auth-loading.component';

/** Erro que o Google/Supabase devolve no retorno (query ou fragmento). */
export interface ErroRetorno {
  readonly codigo: string;
  readonly descricao: string;
}

export function lerErroDoRetorno(url: string): ErroRetorno | null {
  const u = new URL(url, 'http://x');
  const params = new URLSearchParams(u.hash.replace(/^#/, ''));
  u.searchParams.forEach((valor, chave) => params.set(chave, valor));
  const codigo = params.get('error');
  return codigo ? { codigo, descricao: params.get('error_description') ?? '' } : null;
}

/**
 * Retorno do Google. O supabase-js troca o `?code=` pela sessão durante o
 * `AuthFacade.init()` (app initializer), então aqui a sessão já está pronta:
 * só decide para onde ir.
 */
@Component({
  selector: 'la-auth-callback-page',
  imports: [AuthLoadingComponent],
  template: `<main id="conteudo" class="tela"><la-auth-loading /></main>`,
  styles: `
    .tela {
      height: 100%;
      display: grid;
      place-items: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthCallbackPage implements OnInit {
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  ngOnInit(): void {
    void this.router.navigateByUrl(this.destino(), { replaceUrl: true });
  }

  private destino(): string {
    const erro = lerErroDoRetorno(globalThis.location?.href ?? '');
    if (erro) {
      // O hook do banco recusa quem não tem convite com uma mensagem "Acesso não liberado…".
      if (/acesso n[aã]o liberado|convite/i.test(erro.descricao)) return ROTAS.acessoNegado;
      return `${ROTAS.entrar}?erro=${erro.codigo === 'access_denied' ? 'cancelado' : 'falhou'}`;
    }
    const papel = this.auth.papel();
    if (papel) {
      const volta = destinoSeguro(this.auth.consumirVolta());
      const area = areaDoPapel(papel);
      return volta && volta.startsWith(area) ? volta : area;
    }
    if (this.auth.semAcesso()) return ROTAS.acessoNegado;
    return ROTAS.entrar;
  }
}
