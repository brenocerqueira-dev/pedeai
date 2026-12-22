import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

function createToken(exp: number): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ exp })}.signature`;
}

function storeSession(token: string): void {
  localStorage.setItem('pedeai.session', JSON.stringify({
    token,
    usuarioId: 12,
    nome: 'Maria Souza',
    email: 'maria@example.com',
  }));
}

describe('authentication guards', () => {
  beforeEach(() => {
    localStorage.removeItem('pedeai.session');
    localStorage.removeItem('pedeai.token');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([]), AuthService, ToastService],
    });
  });

  afterEach(() => {
    localStorage.removeItem('pedeai.session');
    localStorage.removeItem('pedeai.token');
  });

  it('redirects anonymous users to login and preserves the attempted route', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/pedidos/42' } as RouterStateSnapshot),
    );

    expect(result instanceof UrlTree).toBeTrue();
    if (result instanceof UrlTree) {
      expect(result.queryParams['returnUrl']).toBe('/pedidos/42');
    }
    expect(TestBed.inject(ToastService).messages()[0]?.message).toBe('Faça login para acessar esta página.');
  });

  it('allows access only while the JWT has a valid structure and future expiration', () => {
    storeSession(createToken(Math.floor(Date.now() / 1000) + 3600));
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/pedidos' } as RouterStateSnapshot),
    );

    expect(result).toBeTrue();
    expect(TestBed.inject(AuthService).isAuthenticated()).toBeTrue();
  });

  it('clears expired sessions before redirecting', () => {
    storeSession(createToken(Math.floor(Date.now() / 1000) - 1));
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/anuncios' } as RouterStateSnapshot),
    );

    expect(result instanceof UrlTree).toBeTrue();
    expect(localStorage.getItem('pedeai.session')).toBeNull();
    expect(localStorage.getItem('pedeai.token')).toBeNull();
  });

  it('allows guests to visit login', () => {
    const guestResult = TestBed.runInInjectionContext(() => guestGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
    expect(guestResult).toBeTrue();
  });

  it('redirects authenticated users away from login to the feed', () => {
    storeSession(createToken(Math.floor(Date.now() / 1000) + 3600));
    const authenticatedResult = TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    expect(authenticatedResult instanceof UrlTree).toBeTrue();
    if (authenticatedResult instanceof UrlTree) {
      expect(TestBed.inject(Router).serializeUrl(authenticatedResult)).toBe('/pedidos');
    }
  });
});
