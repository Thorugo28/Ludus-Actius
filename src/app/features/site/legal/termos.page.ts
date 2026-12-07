import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ROTAS } from '@core/routing/route-paths';
import { CampoLegalComponent } from './campo-legal.component';
import { DADOS_LEGAIS, dataPorExtenso, linkEmailPrivacidade } from './dados-legais';

/**
 * Termos de uso (públicos, exigidos pela tela de consentimento OAuth do Google).
 * RASCUNHO em revisão jurídica. Dados do controlador em `dados-legais.ts`.
 * Regra do CREF: nunca citar treinador por nome, só "Equipe Ludus".
 */
@Component({
  selector: 'la-termos-page',
  imports: [RouterLink, CampoLegalComponent],
  templateUrl: './termos.page.html',
  styleUrl: './legal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TermosPage {
  protected readonly rotas = ROTAS;
  protected readonly dados = DADOS_LEGAIS;
  protected readonly atualizadoEm = dataPorExtenso(DADOS_LEGAIS.atualizadoEm);
  protected readonly mailto = linkEmailPrivacidade(DADOS_LEGAIS.emailPrivacidade);
}
