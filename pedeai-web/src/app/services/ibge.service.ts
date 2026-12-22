import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { LocalidadeCidade, LocalidadeEstado } from '../models/market.models';

const IBGE_API = 'https://servicodados.ibge.gov.br/api/v1/localidades';

@Injectable({ providedIn: 'root' })
export class IbgeService {
  constructor(private readonly http: HttpClient) {}

  listarEstados(): Observable<LocalidadeEstado[]> {
    return this.http.get<LocalidadeEstado[]>(`${IBGE_API}/estados?orderBy=nome`);
  }

  listarCidades(uf: string): Observable<LocalidadeCidade[]> {
    return this.http.get<LocalidadeCidade[]>(
      `${IBGE_API}/estados/${encodeURIComponent(uf)}/municipios?orderBy=nome`,
    );
  }
}
