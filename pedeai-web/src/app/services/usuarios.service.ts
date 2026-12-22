import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AtualizarPerfilRequest, PerfilUsuario } from '../models/market.models';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly url = `${environment.apiUrl}/Usuarios/me`;

  constructor(private readonly http: HttpClient) {}

  obterPerfil(): Observable<PerfilUsuario> {
    return this.http.get<PerfilUsuario>(this.url);
  }

  atualizarPerfil(request: AtualizarPerfilRequest): Observable<PerfilUsuario> {
    return this.http.put<PerfilUsuario>(this.url, request);
  }
}
