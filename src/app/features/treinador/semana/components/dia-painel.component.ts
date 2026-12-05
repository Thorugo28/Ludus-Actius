import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DiaDeTreino, ExercicioDoDia, ExercicioPrescrito } from '@shared/types/treino';
import { RpeBadgeComponent } from '@shared/ui/primitives/rpe-badge/rpe-badge.component';
import {
  StatusChipComponent,
  StatusChipTom,
} from '@shared/ui/primitives/status-chip/status-chip.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { textoCarga, textoSerieFeita, textoSeriesReps } from '../../shared/prescricao';

/** Situação de um dia na visão do treinador. */
export function statusDoDia(d: DiaDeTreino): { texto: string; tom: StatusChipTom } {
  if (d.descanso) return { texto: 'Descanso', tom: 'neutro' };
  if (d.feedback) return { texto: 'Concluído', tom: 'sucesso' };
  if (d.exercicios.some((e) => e.series.length > 0 || e.naoFeito))
    return { texto: 'Em andamento', tom: 'info' };
  return { texto: 'Não começado', tom: 'neutro' };
}

/**
 * Um dia da semana, prescrição e registro lado a lado (apresentação).
 * Emite o comentário a salvar e o exercício a ajustar; quem grava é a página.
 */
@Component({
  selector: 'la-dia-painel',
  imports: [
    MatButtonModule,
    MatIconModule,
    RpeBadgeComponent,
    StatusChipComponent,
    SurfaceComponent,
  ],
  template: `
    @let d = dia();
    <la-surface padding="none">
      <header class="topo">
        <h2 class="titulo" [id]="'dia-' + d.numero">Dia {{ d.numero }}</h2>
        <la-status-chip [texto]="status().texto" [tom]="status().tom" />
      </header>

      @if (!d.descanso) {
        <div class="table-wrap plano">
          <table class="table table-cartoes" [attr.aria-label]="'Exercícios do dia ' + d.numero">
            <thead>
              <tr>
                <th scope="col">Exercício</th>
                <th scope="col">Prescrição</th>
                <th scope="col">Registro do aluno</th>
                <th scope="col"><span class="visually-hidden">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              @for (e of d.exercicios; track e.prescricao.id) {
                <tr [class.nao-feito]="e.naoFeito">
                  <td class="principal">
                    <strong>{{ e.prescricao.posicao }}. {{ e.prescricao.nome }}</strong>
                    @if (detalhes(e); as extra) {
                      <span class="secundario">{{ extra }}</span>
                    }
                  </td>
                  <td data-rotulo="Prescrição">
                    <span class="prescricao">
                      {{ textoSeriesReps(e.prescricao) }}
                      @if (textoCarga(e.prescricao); as c) {
                        · {{ c }}
                      }
                      <la-rpe-badge [min]="e.prescricao.rpeMin" [max]="e.prescricao.rpeMax" />
                    </span>
                  </td>
                  <td data-rotulo="Registro">
                    @if (e.naoFeito) {
                      <la-status-chip texto="Não fez" tom="aviso" />
                    } @else if (e.series.length === 0) {
                      <span class="secundario">—</span>
                    } @else {
                      <span class="series">
                        @for (s of e.series; track s.numero) {
                          <span class="serie" [title]="'Série ' + s.numero">{{
                            textoSerieFeita(s)
                          }}</span>
                        }
                      </span>
                    }
                  </td>
                  <td class="td-actions sem-rotulo">
                    @if (!somenteLeitura()) {
                      <button
                        mat-icon-button
                        type="button"
                        [attr.aria-label]="'Ajustar ' + e.prescricao.nome"
                        (click)="ajustar.emit(e.prescricao)"
                      >
                        <mat-icon aria-hidden="true">edit</mat-icon>
                      </button>
                    }
                    @if (editavel() && !temRegistro(e)) {
                      <button
                        mat-icon-button
                        type="button"
                        [attr.aria-label]="'Remover ' + e.prescricao.nome"
                        (click)="remover.emit(e.prescricao)"
                      >
                        <mat-icon aria-hidden="true">delete</mat-icon>
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (editavel()) {
          <div class="adicionar">
            <button mat-button type="button" (click)="adicionar.emit()">
              <mat-icon aria-hidden="true">add</mat-icon>
              Adicionar exercício
            </button>
          </div>
        }

        <div class="rodape">
          @if (somenteLeitura()) {
            <div class="bloco">
              <span class="rotulo">Comentário do treinador</span>
              <p class="comentario-leitura">{{ d.comentarioTreinador || '—' }}</p>
            </div>
          } @else {
            <div class="bloco">
              <label class="rotulo" [for]="'comentario-' + d.id">Comentário do treinador</label>
              <textarea
                class="campo"
                rows="2"
                [id]="'comentario-' + d.id"
                [value]="rascunho()"
                (input)="rascunho.set($any($event.target).value)"
              ></textarea>
              <div class="acoes">
                <button
                  mat-stroked-button
                  type="button"
                  [disabled]="!mudou() || salvando()"
                  (click)="salvarComentario.emit(rascunho())"
                >
                  {{ salvando() ? 'Salvando…' : 'Salvar comentário' }}
                </button>
              </div>
            </div>
          }

          <div
            class="bloco feedback"
            [attr.aria-label]="'Feedback do dia ' + d.numero"
            role="group"
          >
            <span class="rotulo">Feedback do aluno</span>
            @if (d.feedback; as f) {
              <p class="notas">
                Satisfação <strong>{{ f.satisfacao ?? '—' }}/5</strong> · Dificuldade
                <strong>{{ f.dificuldade ?? '—' }}/5</strong>
              </p>
              <p class="chips">
                @if (f.incomodo) {
                  <la-status-chip texto="Sentiu incômodo" tom="perigo" icone="healing" />
                } @else if (f.incomodo === false) {
                  <la-status-chip texto="Sem incômodo" tom="sucesso" />
                }
                @if (f.ritmoOk === false) {
                  <la-status-chip texto="Ritmo não encaixa na rotina" tom="aviso" />
                }
              </p>
              @if (f.texto) {
                <p class="texto">“{{ f.texto }}”</p>
              }
            } @else {
              <p class="secundario">Sem feedback ainda.</p>
            }
          </div>
        </div>
      } @else {
        <p class="secundario descanso">Dia de descanso.</p>
      }
    </la-surface>
  `,
  styleUrls: ['../../shared/painel.css', './dia-painel.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DiaPainelComponent {
  readonly dia = input.required<DiaDeTreino>();
  readonly salvando = input(false);
  /** Aluno de outro treinador: sem ajustar, adicionar, remover nem comentar. */
  readonly somenteLeitura = input(false);
  readonly salvarComentario = output<string>();
  readonly ajustar = output<ExercicioPrescrito>();
  readonly adicionar = output<void>();
  readonly remover = output<ExercicioPrescrito>();

  protected readonly rascunho = linkedSignal(() => this.dia().comentarioTreinador ?? '');
  protected readonly mudou = computed(
    () => this.rascunho().trim() !== (this.dia().comentarioTreinador ?? '').trim(),
  );
  protected readonly status = computed(() => statusDoDia(this.dia()));
  /** Exercícios só entram ou saem enquanto o dia não foi concluído (sem feedback). */
  protected readonly editavel = computed(
    () => !this.somenteLeitura() && !this.dia().descanso && !this.dia().feedback,
  );
  protected readonly textoSeriesReps = textoSeriesReps;
  protected readonly textoCarga = textoCarga;
  protected readonly textoSerieFeita = textoSerieFeita;

  protected temRegistro(e: ExercicioDoDia): boolean {
    return e.naoFeito || e.series.length > 0;
  }

  protected detalhes(e: ExercicioDoDia): string | null {
    const p = e.prescricao;
    const partes = [p.equipamento, p.intervaloTexto ? `intervalo ${p.intervaloTexto}` : null];
    return partes.filter(Boolean).join(' · ') || null;
  }
}
