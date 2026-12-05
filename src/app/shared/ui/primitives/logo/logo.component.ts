import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Capacete vetorial + logotipo "LUDUS ACTIUS / MMXIV".
 * Símbolo em public/marca/ (vetor aprovado pelo Miguel em dez/2026; origem:
 * Imagens/logo-vetor/ fora do repositório). O portal é escuro, então o padrão é a variante
 * para fundo escuro; a clara fica para impressão/exportação.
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
  readonly fundo = input<'claro' | 'escuro'>('escuro');
  readonly tamanho = input<'sm' | 'md'>('md');
  readonly mostrarNome = input(true);

  protected readonly simbolo = computed(() =>
    this.fundo() === 'escuro' ? 'marca/ludus-simbolo-fundo-escuro.svg' : 'marca/ludus-simbolo.svg',
  );
}
