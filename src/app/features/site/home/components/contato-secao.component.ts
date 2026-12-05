import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { CanalContato } from '../../contato/contato-site';

/** Seção "Faça parte do Ludus!": só os canais de contato, sem formulário. */
@Component({
  selector: 'la-contato-secao',
  imports: [MatButtonModule],
  template: `
    <h2 id="contato-titulo" class="titulo-secao">Faça parte do Ludus!</h2>
    <p class="texto">Contate-nos pelo WhatsApp, Instagram ou e-mail.</p>
    <ul class="canais">
      @for (canal of canais(); track canal.id) {
        <li class="canal">
          <span class="rotulo">{{ canal.rotulo }}</span>
          @if (canal.href) {
            @if (canal.externo) {
              <a class="valor" [href]="canal.href" target="_blank" rel="noopener">{{
                canal.valor
              }}</a>
            } @else {
              <a class="valor" [href]="canal.href">{{ canal.valor }}</a>
            }
          } @else {
            <span class="em-breve">Em breve</span>
          }
        </li>
      }
    </ul>
    @if (linkWhatsapp(); as href) {
      <a mat-flat-button [href]="href" target="_blank" rel="noopener">Falar no WhatsApp</a>
    }
  `,
  styleUrl: './contato-secao.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContatoSecaoComponent {
  readonly canais = input.required<CanalContato[]>();

  protected readonly linkWhatsapp = computed(
    () => this.canais().find((c) => c.id === 'whatsapp')?.href ?? null,
  );
}
