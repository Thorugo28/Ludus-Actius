import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { ROTAS } from '@core/routing/route-paths';

/** Home provisória: só o hero da marca. Conteúdo final na etapa 7. */
@Component({
  selector: 'la-home-page',
  imports: [RouterLink, MatButtonModule],
  templateUrl: './home.page.html',
  styleUrl: './home.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  protected readonly rotas = ROTAS;
}
