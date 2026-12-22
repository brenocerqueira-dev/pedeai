import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

function createToken(exp: number): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ exp })}.signature`;
}

describe('AuthService JWT session validation', () => {
  beforeEach(() => {
    localStorage.removeItem('pedeai.session');
    localStorage.removeItem('pedeai.token');
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
  });

  afterEach(() => {
    localStorage.removeItem('pedeai.session');
    localStorage.removeItem('pedeai.token');
  });

  it('accepts a well-formed JWT with a future exp claim', () => {
    localStorage.setItem('pedeai.session', JSON.stringify({
      token: createToken(Math.floor(Date.now() / 1000) + 60),
      usuarioId: 1,
      nome: 'Ana Silva',
      email: 'ana@example.com',
    }));
    const auth = TestBed.inject(AuthService);

    expect(auth.isAuthenticated()).toBeTrue();
    expect(localStorage.getItem('pedeai.token')).toContain('.');
  });

  it('clears a malformed or expired token from both storage keys', () => {
    localStorage.setItem('pedeai.session', JSON.stringify({
      token: 'alterado',
      usuarioId: 1,
      nome: 'Ana Silva',
      email: 'ana@example.com',
    }));
    localStorage.setItem('pedeai.token', 'alterado');

    expect(TestBed.inject(AuthService).isAuthenticated()).toBeFalse();
    expect(localStorage.getItem('pedeai.session')).toBeNull();
    expect(localStorage.getItem('pedeai.token')).toBeNull();
  });
});
