import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { ToastService } from '../services/toast.service';
import { environment } from '../../environments/environment';

const apiUrl = environment.apiUrl;

@Component({ standalone: true, template: '' })
class InterceptorLoginTestComponent {}

function createToken(exp: number): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ exp })}.signature`;
}

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;

  beforeEach(() => {
    const token = createToken(Math.floor(Date.now() / 1000) + 3600);
    localStorage.setItem('pedeai.session', JSON.stringify({
      token,
      usuarioId: 1,
      nome: 'Teste',
      email: 'teste@example.com',
    }));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', component: InterceptorLoginTestComponent }]),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    controller.verify();
    localStorage.removeItem('pedeai.session');
    localStorage.removeItem('pedeai.token');
  });

  it('does not send credentials to the IBGE API', () => {
    http.get('https://servicodados.ibge.gov.br/api/v1/localidades/estados', {
      headers: { Authorization: 'Bearer manually-set-token' },
    }).subscribe();

    const request = controller.expectOne('https://servicodados.ibge.gov.br/api/v1/localidades/estados');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush([]);
  });

  it('sends the bearer token to the application API', () => {
    http.get(`${apiUrl}/Pedidos`).subscribe();

    const request = controller.expectOne(`${apiUrl}/Pedidos`);
    expect(request.request.headers.get('Authorization')).toContain('Bearer ');
    request.flush([]);
  });

  it('does not leak the bearer token to unrelated external hosts', () => {
    http.get('https://example.com/api/Pedidos', {
      headers: { Authorization: 'Bearer manually-set-token' },
    }).subscribe();

    const request = controller.expectOne('https://example.com/api/Pedidos');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush([]);
  });

  it('clears the local session and notifies on an authenticated 401', () => {
    http.get(`${apiUrl}/Pedidos`).subscribe({ error: () => {} });
    controller.expectOne(`${apiUrl}/Pedidos`).flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(localStorage.getItem('pedeai.session')).toBeNull();
    expect(TestBed.inject(ToastService).messages()[0]?.message).toContain('Sua sessão expirou');
  });

  it('shows an access denied toast on 403', () => {
    http.get(`${apiUrl}/Pedidos`).subscribe({ error: () => {} });
    controller.expectOne(`${apiUrl}/Pedidos`).flush(
      { message: 'Forbidden' },
      { status: 403, statusText: 'Forbidden' },
    );

    expect(TestBed.inject(ToastService).messages()[0]?.type).toBe('error');
    expect(TestBed.inject(ToastService).messages()[0]?.message).toContain('Acesso negado');
  });
});
