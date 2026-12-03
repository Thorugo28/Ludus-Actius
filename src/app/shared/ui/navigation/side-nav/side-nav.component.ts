import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavItem } from '../nav-item/nav-item';

/** Navegação lateral do painel do treinador. Recolhida mostra só os ícones (com tooltip). */
@Component({
  selector: 'la-side-nav',
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule],
  templateUrl: './side-nav.component.html',
  styleUrl: './side-nav.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.recolhida]': 'recolhida()' },
})
export class SideNavComponent {
  readonly itens = input.required<readonly NavItem[]>();
  readonly recolhida = input(false);
  readonly rotulo = input('Navegação do painel');
  /** Emitido ao escolher um item (o layout fecha a gaveta no celular). */
  readonly navegou = output<void>();
}
