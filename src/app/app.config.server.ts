import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { AuthFacade } from '@core/auth/auth.facade';
import { AuthFacadeServidor } from '@core/auth/auth.facade.server';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

/** Config da pré-renderização: igual à do navegador, mas sem sessão (ninguém logado). */
export const configServidor: ApplicationConfig = mergeApplicationConfig(appConfig, {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: AuthFacade, useClass: AuthFacadeServidor },
  ],
});
