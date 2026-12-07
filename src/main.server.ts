import { BootstrapContext, bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { configServidor } from './app/app.config.server';

/**
 * Entrada usada só no build, para pré-renderizar as páginas públicas (/, /privacidade,
 * /termos) em HTML estático. Não há servidor em produção: ver `app.routes.server.ts`.
 */
const bootstrap = (context: BootstrapContext) =>
  bootstrapApplication(AppComponent, configServidor, context);

export default bootstrap;
