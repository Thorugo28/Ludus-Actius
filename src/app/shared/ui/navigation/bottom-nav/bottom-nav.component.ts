import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavItem } from '../nav-item/nav-item';

/**
 * Barra inferior do app do aluno. No celular fica embaixo, ao alcance do polegar;
 * a partir de 900 px vira trilho lateral (o layout decide a posição).
 */
@Component({
  selector: 'la-bottom-nav',
  imports: [RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './bottom-nav.component.html',
  styleUrl: './bottom-nav.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BottomNavComponent {
  readonly itens = input.required<readonly NavItem[]>();
  readonly rotulo = input('Navegação principal');
}
