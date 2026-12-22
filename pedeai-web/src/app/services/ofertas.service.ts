import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Oferta, OfertaRequest } from '../models/market.models';

@Injectable({ providedIn: 'root' })
export class OfertasService {
  constructor(private readonly http: HttpClient) {}

  criar(pedidoId: number, request: OfertaRequest): Observable<Oferta> {
    return this.http.post<Oferta>(`${environment.apiUrl}/pedidos/${pedidoId}/ofertas`, request);
  }

  listarDoPedido(pedidoId: number): Observable<Oferta[]> {
    return this.http.get<Oferta[]>(`${environment.apiUrl}/pedidos/${pedidoId}/ofertas`);
  }

  minhas(): Observable<Oferta[]> {
    return this.http.get<Oferta[]>(`${environment.apiUrl}/ofertas/minhas`);
  }

  aceitar(id: number): Observable<unknown> {
    return this.http.patch(`${environment.apiUrl}/ofertas/${id}/aceitar`, {});
  }

  recusar(id: number): Observable<unknown> {
    return this.http.patch(`${environment.apiUrl}/ofertas/${id}/recusar`, {});
  }
}
