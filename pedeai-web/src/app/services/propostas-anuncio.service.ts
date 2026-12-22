import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CriarPropostaAnuncioRequest, PropostaAnuncio } from '../models/market.models';

@Injectable({ providedIn: 'root' })
export class PropostasAnuncioService {
  constructor(private readonly http: HttpClient) {}

  criar(anuncioId: number, request: CriarPropostaAnuncioRequest): Observable<PropostaAnuncio> {
    return this.http.post<PropostaAnuncio>(
      `${environment.apiUrl}/anuncios/${anuncioId}/propostas`,
      request,
    );
  }

  listarDoAnuncio(anuncioId: number): Observable<PropostaAnuncio[]> {
    return this.http.get<PropostaAnuncio[]>(
      `${environment.apiUrl}/anuncios/${anuncioId}/propostas`,
    );
  }

  minhas(): Observable<PropostaAnuncio[]> {
    return this.http.get<PropostaAnuncio[]>(`${environment.apiUrl}/propostas-anuncios/minhas`);
  }

  recebidas(): Observable<PropostaAnuncio[]> {
    return this.http.get<PropostaAnuncio[]>(`${environment.apiUrl}/propostas-anuncios/recebidas`);
  }

  aceitar(id: number): Observable<unknown> {
    return this.http.patch(`${environment.apiUrl}/propostas-anuncios/${id}/aceitar`, {});
  }

  recusar(id: number): Observable<unknown> {
    return this.http.patch(`${environment.apiUrl}/propostas-anuncios/${id}/recusar`, {});
  }
}
