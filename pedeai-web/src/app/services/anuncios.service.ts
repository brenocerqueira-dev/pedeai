import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Anuncio,
  AnuncioCreateResponse,
  AnuncioRequest,
  ListingFilters,
  UpdateStatusRequest,
} from '../models/market.models';

@Injectable({ providedIn: 'root' })
export class AnunciosService {
  private readonly url = `${environment.apiUrl}/Anuncios`;

  constructor(private readonly http: HttpClient) {}

  listar(filters: ListingFilters = {}): Observable<Anuncio[]> {
    let params = new HttpParams();
    if (filters.categoriaId) params = params.set('categoriaId', filters.categoriaId);
    if (filters.estado) params = params.set('estado', filters.estado);
    if (filters.cidade) params = params.set('cidade', filters.cidade);
    if (filters.busca) params = params.set('busca', filters.busca);
    return this.http.get<Anuncio[]>(this.url, { params });
  }

  meus(): Observable<Anuncio[]> {
    return this.http.get<Anuncio[]>(`${this.url}/meus`);
  }

  obter(id: number): Observable<Anuncio> {
    return this.http.get<Anuncio>(`${this.url}/${id}`);
  }

  criar(request: AnuncioRequest): Observable<AnuncioCreateResponse> {
    return this.http.post<AnuncioCreateResponse>(this.url, request);
  }

  atualizar(id: number, request: AnuncioRequest): Observable<AnuncioCreateResponse> {
    return this.http.put<AnuncioCreateResponse>(`${this.url}/${id}`, request);
  }

  atualizarStatus(id: number, request: UpdateStatusRequest): Observable<AnuncioCreateResponse> {
    return this.http.patch<AnuncioCreateResponse>(`${this.url}/${id}`, request);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
