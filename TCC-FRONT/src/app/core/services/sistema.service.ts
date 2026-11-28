import { computed, inject, Injectable, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, retry } from 'rxjs';
import { SistemaInfo } from '../models/api.models';
import { ApiService } from './api.service';

/**
 * Versão das tabelas paramétricas e contas de demonstração, carregadas uma vez. Na hospedagem
 * gratuita a API dorme quando fica sem uso e leva alguns minutos para voltar; por isso a
 * consulta é repetida a cada 10 segundos por até 10 minutos.
 */
@Injectable({ providedIn: 'root' })
export class SistemaService {
  /** A API não respondeu dentro do prazo das novas tentativas. */
  readonly indisponivel = signal(false);

  readonly info = toSignal<SistemaInfo | null>(
    inject(ApiService).sistemaInfo().pipe(
      retry({ count: 60, delay: 10_000 }),
      catchError(() => {
        this.indisponivel.set(true);
        return of(null);
      }),
    ),
    { initialValue: null },
  );

  readonly versao = computed(() => this.info()?.versaoParametros ?? null);

  /** As doses ainda não têm valor agronômico: parâmetros não conferidos com o manual. */
  readonly parametrosNaoConferidos = computed(() => {
    const versao = this.versao();
    return versao !== null && !versao.conferidaManual;
  });
}
