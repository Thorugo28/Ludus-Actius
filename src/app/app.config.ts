import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import {
  ApplicationConfig,
  ErrorHandler,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MatIconRegistry } from '@angular/material/icon';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { GlobalErrorHandler } from '@core/errors/global-error-handler';
import { PageTitleStrategy } from '@core/routing/page-title.strategy';
import { environment } from '@env/environment';
import { provideDadosDemo } from '@features/aluno/data/mock/repositorios-mock';
import { provideEvolucaoDemo } from '@shared/evolucao/mock/evolucao-mock.repository';
import { provideDadosTreinadorDemo } from '@features/treinador/data/mock/repositorios-treinador-mock';
import { routes } from './app.routes';

registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    { provide: TitleStrategy, useExisting: PageTitleStrategy },
    // Lê a sessão (e troca o ?code= do Google pela sessão) antes da 1ª rota.
    provideAppInitializer(() => inject(AuthFacade).init()),
    // Modo demonstração (npm run start:demo, E2E): dados falsos no navegador, sem Supabase.
    ...(environment.demo
      ? [...provideDadosDemo(), ...provideDadosTreinadorDemo(), ...provideEvolucaoDemo()]
      : []),
    // Ícones: Material Symbols (fonte carregada no index.html).
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined');
    }),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: MAT_DATE_LOCALE, useValue: 'pt-BR' },
    provideNativeDateAdapter(),
    // Padrão dos mat-form-field (CAMPOS_PADRAO) e textos do paginador (PAGINADOR_PT_BR) ficam
    // nos providers de quem usa: importar os tokens aqui levava form-field, paginator e
    // @angular/forms (~145 kB) para o bundle inicial.
  ],
};
