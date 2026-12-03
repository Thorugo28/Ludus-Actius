import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ROTAS } from '@core/routing/route-paths';

/** Rota inexistente. */
@Component({
  selector: 'la-not-found',
  imports: [MatIconModule, MatButtonModule, RouterLink],
  template: `
    <main id="conteudo" class="pagina">
      <mat-icon class="icone" aria-hidden="true">explore_off</mat-icon>
      <h1 class="titulo">Página não encontrada</h1>
      <p class="mensagem">O endereço que você abriu não existe ou mudou de lugar.</p>
      <div class="acoes">
        <a mat-flat-button [routerLink]="rotas.home">Ir para o início</a>
      </div>
    </main>
  `,
  styleUrl: '../feedback.css',
  styles: `
    :host {
      height: 100%;
      justify-content: center;
    }
    .pagina {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {
  protected readonly rotas = ROTAS;
}
