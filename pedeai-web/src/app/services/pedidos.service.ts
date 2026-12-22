import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ListingFilters,
  Pedido,
  PedidoCreateResponse,
  PedidoRequest,
  UpdateStatusRequest,
} from '../models/market.models';

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly url = `${environment.apiUrl}/Pedidos`;

  constructor(private readonly http: HttpClient) {}

  listar(filters: ListingFilters = {}): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(this.url, { params: this.toParams(filters) });
  }

  meus(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.url}/meus`);
  }

  obter(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.url}/${id}`);
  }

  criar(request: PedidoRequest): Observable<PedidoCreateResponse> {
    return this.http.post<PedidoCreateResponse>(this.url, request);
  }

  atualizar(id: number, request: PedidoRequest): Observable<PedidoCreateResponse> {
    return this.http.put<PedidoCreateResponse>(`${this.url}/${id}`, request);
  }

  atualizarStatus(id: number, request: UpdateStatusRequest): Observable<PedidoCreateResponse> {
    return this.http.patch<PedidoCreateResponse>(`${this.url}/${id}`, request);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  private toParams(filters: ListingFilters): HttpParams {
    let params = new HttpParams();
    if (filters.categoriaId) params = params.set('categoriaId', filters.categoriaId);
    if (filters.estado) params = params.set('estado', filters.estado);
    if (filters.cidade) params = params.set('cidade', filters.cidade);
    if (filters.busca) params = params.set('busca', filters.busca);
    return params;
  }
}
