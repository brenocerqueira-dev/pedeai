import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Notificacao } from '../models/market.models';
import { ToastService } from './toast.service';

@Injectable({ providedIn: 'root' })
export class NotificacoesService {
  private readonly url = `${environment.apiUrl}/Notificacoes`;
  private readonly toast = inject(ToastService);
  readonly unreadCount = signal(0);

  constructor(private readonly http: HttpClient) {}

  listar(): Observable<Notificacao[]> {
    return this.http.get<Notificacao[]>(this.url).pipe(
      tap((notificacoes) => this.unreadCount.set(notificacoes.filter((item) => !item.lida).length)),
    );
  }

  atualizarContagem(): void {
    this.listar().subscribe({
      error: () => this.toast.show('error', 'Não foi possível atualizar a contagem de notificações.'),
    });
  }

  marcarComoLida(id: number): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/lida`, {}).pipe(
      tap(() => this.unreadCount.update((count) => Math.max(0, count - 1))),
    );
  }
}
