import { DOCUMENT } from '@angular/common';
import { afterRenderEffect, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ROTAS, SECOES_SITE } from '@core/routing/route-paths';
import { canaisDeContato, CONTATO_SITE } from '../contato/contato-site';
import { ContatoSecaoComponent } from './components/contato-secao.component';

/**
 * Home do site público, página única como a POC aprovada pelo Miguel: hero, Como funciona,
 * Faça parte (#contato). O Conheça-nos saiu a pedido do Miguel (05/12/2026). Regra do CREF: nunca citar treinador por
 * nome, só "Equipe Ludus".
 */
@Component({
  selector: 'la-home-page',
  imports: [RouterLink, MatButtonModule, ContatoSecaoComponent],
  templateUrl: './home.page.html',
  styleUrl: './home.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  protected readonly rotas = ROTAS;
  protected readonly secoes = SECOES_SITE;
  protected readonly canais = canaisDeContato(CONTATO_SITE);

  protected readonly passos = [
    {
      titulo: 'Planejamento',
      texto:
        'Ciclo montado para o seu objetivo, com cargas, repetições e RPE alvo para cada série.',
    },
    {
      titulo: 'Registro no treino',
      texto: 'Pelo celular, no meio da academia, você anota peso e repetições de cada série.',
    },
    {
      titulo: 'Ajuste semanal',
      texto:
        'Seu feedback de cada dia orienta a semana seguinte. Resultados constantes e base sólida.',
    },
  ] as const;

  private readonly documento = inject(DOCUMENT);
  private readonly fragmento = toSignal(inject(ActivatedRoute).fragment);

  constructor() {
    // A rolagem mora no .conteudo do site-layout (não na janela), então o anchorScrolling do
    // router não alcança: rola até a seção pedida no fragmento (#contato).
    afterRenderEffect(() => {
      const id = this.fragmento();
      if (id) this.documento.getElementById(id)?.scrollIntoView?.({ block: 'start' });
    });
  }
}
