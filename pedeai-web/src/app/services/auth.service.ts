import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, AuthSession, LoginRequest, RegisterRequest } from '../models/market.models';

const STORAGE_KEY = 'pedeai.session';
const TOKEN_KEY = 'pedeai.token';

export function isStructurallyValidJwt(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) return false;

  try {
    const decode = (part: string): Record<string, unknown> | null => {
      const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
      const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
      return value && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
    };

    const header = decode(parts[0]);
    const payload = decode(parts[1]);
    return !!header &&
      typeof header['alg'] === 'string' &&
      header['alg'] === 'HS256' &&
      !!payload &&
      typeof payload['exp'] === 'number' &&
      Number.isFinite(payload['exp']) &&
      payload['exp'] > Date.now() / 1000;
  } catch {
    return false;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly session = signal<AuthSession | null>(this.readSession());
  readonly currentUser = this.session.asReadonly();

  constructor(private readonly http: HttpClient) {}

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/Auth/register`, request).pipe(
      tap((response) => this.saveSession(response)),
    );
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/Auth/login`, request).pipe(
      tap((response) => this.saveSession(response)),
    );
  }

  isAuthenticated(): boolean {
    const session = this.session();
    if (!session) return false;
    if (!isStructurallyValidJwt(session.token)) {
      this.logout();
      return false;
    }
    return true;
  }

  getCurrentUser(): AuthSession | null {
    return this.isAuthenticated() ? this.session() : null;
  }

  getAccessToken(): string | null {
    return this.isAuthenticated() ? this.session()?.token ?? null : null;
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TOKEN_KEY);
    this.session.set(null);
  }

  atualizarFotoEUsuario(usuario: Partial<AuthSession>): void {
    const atual = this.session();
    if (!atual) return;
    const atualizado = { ...atual, ...usuario };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(atualizado));
    this.session.set(atualizado);
  }

  private saveSession(session: AuthSession): void {
    if (!isStructurallyValidJwt(session.token)) {
      throw new Error('A API retornou um token de acesso inválido.');
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    localStorage.setItem(TOKEN_KEY, session.token);
    this.session.set(session);
  }

  private readSession(): AuthSession | null {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }

    try {
      const session = JSON.parse(stored) as Partial<AuthSession>;
      if (
        typeof session.token !== 'string' ||
        typeof session.usuarioId !== 'number' ||
        !Number.isInteger(session.usuarioId) ||
        session.usuarioId < 1 ||
        typeof session.nome !== 'string' ||
        !session.nome.trim() ||
        typeof session.email !== 'string' ||
        !session.email.trim() ||
        !isStructurallyValidJwt(session.token)
      ) {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(TOKEN_KEY);
        return null;
      }
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (storedToken && storedToken !== session.token) {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(TOKEN_KEY);
        return null;
      }
      localStorage.setItem(TOKEN_KEY, session.token);
      return {
        token: session.token,
        usuarioId: session.usuarioId,
        nome: session.nome,
        email: session.email,
        fotoUrl: session.fotoUrl,
      };
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
  }
}
