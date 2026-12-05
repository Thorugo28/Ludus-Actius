import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { injectQueryParamsSync, param } from '@core/routing/query-params-sync';
import { ROTAS } from '@core/routing/route-paths';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { PageHeaderComponent } from '@shared/ui/primitives/page-header/page-header.component';
import { StatusChipComponent } from '@shared/ui/primitives/status-chip/status-chip.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { dataCurta } from '@shared/utils/datas';
import { CicloComSemanas } from '../data/painel.types';
import { ArquivoGerado, ExportacaoState } from './exportacao.state';

const SEM_CICLO = 'sem-ciclo';

/** Baixa o arquivo gerado no navegador. */
export function baixarArquivo(arquivo: Pick<ArquivoGerado, 'nome' | 'blob'>): void {
  const url = URL.createObjectURL(arquivo.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = arquivo.nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exportar planilha (roadmap, etapa 5): escolhe aluno, ciclo e semanas e baixa o .xlsx
 * no layout v2, que abre no Google Sheets e pode ser reimportado.
 * Aceita `?aluno=&ciclo=&semanas=id,id` (links da tela do aluno e da semana).
 */
@Component({
  selector: 'la-exportar-page',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatIconModule,
    RouterLink,
    ErrorRetryComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatusChipComponent,
    SurfaceComponent,
  ],
  providers: [ExportacaoState],
  templateUrl: './exportar.page.html',
  styleUrls: ['../shared/painel.css', './exportar.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExportarPage implements OnInit {
  protected readonly state = inject(ExportacaoState);
  private readonly url = injectQueryParamsSync({
    aluno: param.texto(),
    ciclo: param.texto(),
    semanas: param.texto(),
  });

  protected readonly rotas = ROTAS.painel;
  protected readonly SEM_CICLO = SEM_CICLO;
  protected readonly dataCurta = dataCurta;

  ngOnInit(): void {
    const { aluno, ciclo, semanas } = this.url.valores();
    void this.state.carregarAlunos();
    if (aluno) {
      void this.state.escolherAluno(aluno, {
        ciclo: ciclo ? (ciclo === SEM_CICLO ? null : ciclo) : undefined,
        semanas: semanas ? semanas.split(',') : undefined,
      });
    }
  }

  protected onAluno(id: string): void {
    void this.url.atualizar({ aluno: id, ciclo: '', semanas: '' });
    void this.state.escolherAluno(id || null);
  }

  protected onCiclo(valor: string): void {
    const id = valor === SEM_CICLO ? null : valor;
    void this.url.atualizar({ ciclo: valor, semanas: '' });
    this.state.escolherCiclo(id);
  }

  protected valorCiclo(c: CicloComSemanas): string {
    return c.id ?? SEM_CICLO;
  }

  protected rotuloCiclo(c: CicloComSemanas): string {
    const nome =
      c.id === null
        ? 'Semanas sem ciclo'
        : (c.nome ??
          (c.dataInicio || c.criadoEm
            ? `Ciclo de ${dataCurta((c.dataInicio ?? c.criadoEm)!)}`
            : 'Ciclo'));
    const n = c.semanas.length;
    return `${nome} · ${n} ${n === 1 ? 'semana' : 'semanas'}`;
  }

  protected async baixar(): Promise<void> {
    const arquivo = await this.state.gerar();
    if (arquivo) baixarArquivo(arquivo);
  }

  protected baixarDeNovo(arquivo: ArquivoGerado): void {
    baixarArquivo(arquivo);
  }
}
