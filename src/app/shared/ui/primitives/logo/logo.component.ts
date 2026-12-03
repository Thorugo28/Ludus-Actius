import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Capacete + logotipo "LUDUS ACTIUS / MMXIV".
 * Desenho provisório baseado nas imagens da marca, até chegar o vetor oficial.
 */
@Component({
  selector: 'la-logo',
  templateUrl: './logo.component.html',
  styleUrl: './logo.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.sobre-escuro]': "fundo() === 'escuro'",
    '[class.tamanho-sm]': "tamanho() === 'sm'",
  },
})
export class LogoComponent {
  /** Cor do fundo onde o logo está. */
  readonly fundo = input<'claro' | 'escuro'>('claro');
  readonly tamanho = input<'sm' | 'md'>('md');
  readonly mostrarNome = input(true);
}
