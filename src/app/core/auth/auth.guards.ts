import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router, UrlTree } from '@angular/router';
import { PARAM_VOLTA, ROTAS } from '../routing/route-paths';
import { AuthFacade } from './auth.facade';
import { Papel } from './auth.types';

/**
 * Guards são conveniência de navegação, NÃO proteção (CLAUDE.md, regra 9).
 * A segurança mora no banco (RLS: supabase/migrations/*_rls.sql).
 */

/** Área inicial de cada papel. */
export function areaDoPapel(papel: Papel): string {
  return papel === 'treinador' ? ROTAS.painel.alunos : ROTAS.app.inicio;
}

/**
 * Exige sessão com papel. Logado sem convite vai para /acesso-negado;
 * sem sessão vai para /entrar?volta=<url pedida>.
 */
export const authGuard: CanActivateFn = (_rota, estado): boolean | UrlTree => {
  const auth = inject(AuthFacade);
  if (auth.autenticado()) return true;
  const router = inject(Router);
  if (auth.semAcesso()) return router.parseUrl(ROTAS.acessoNegado);
  return router.createUrlTree([ROTAS.entrar], {
    queryParams: { [PARAM_VOLTA]: estado.url },
  });
};

/** Papel errado vai para a área certa do seu papel. */
export function papelGuard(papel: Papel): CanActivateFn {
  return (): boolean | UrlTree => {
    const atual = inject(AuthFacade).papel();
    if (atual === papel) return true;
    const router = inject(Router);
    return router.parseUrl(atual ? areaDoPapel(atual) : ROTAS.entrar);
  };
}

/** Usuário logado que abre /entrar vai direto para sua área. */
export const anonGuard: CanMatchFn = (): boolean | UrlTree => {
  const papel = inject(AuthFacade).papel();
  return papel ? inject(Router).parseUrl(areaDoPapel(papel)) : true;
};
