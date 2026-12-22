import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Observable, firstValueFrom, of } from 'rxjs';
import { AnunciosService } from '../services/anuncios.service';
import { PedidosService } from '../services/pedidos.service';
import { ToastService } from '../services/toast.service';
import { listingOwnerGuard } from './listing-owner.guard';

function storeValidSession(): void {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ exp: Math.floor(Date.now() / 1000) + 3600 })}.signature`;
  localStorage.setItem('pedeai.session', JSON.stringify({
    token,
    usuarioId: 12,
    nome: 'Maria Souza',
    email: 'maria@example.com',
  }));
}

function createRouteSnapshot(): ActivatedRouteSnapshot {
  const route = new ActivatedRouteSnapshot();
  route.params = { id: '42' };
  route.data = { kind: 'pedido' };
  return route;
}

describe('listingOwnerGuard', () => {
  afterEach(() => {
    localStorage.removeItem('pedeai.session');
    localStorage.removeItem('pedeai.token');
  });

  it('allows the owner to edit their request', async () => {
    storeValidSession();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: PedidosService, useValue: { obter: () => of({ compradorId: 12 }) } },
        { provide: AnunciosService, useValue: { obter: () => of({ vendedorId: 22 }) } },
        ToastService,
      ],
    });
    const result = TestBed.runInInjectionContext(() =>
      listingOwnerGuard(
        createRouteSnapshot(),
        { url: '/pedidos/42/editar' } as RouterStateSnapshot,
      ),
    );

    expect(result instanceof Observable).toBeTrue();
    if (result instanceof Observable) expect(await firstValueFrom(result)).toBeTrue();
  });

  it('blocks non-owners and redirects to the user area', async () => {
    storeValidSession();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: PedidosService, useValue: { obter: () => of({ compradorId: 99 }) } },
        { provide: AnunciosService, useValue: { obter: () => of({ vendedorId: 22 }) } },
        ToastService,
      ],
    });
    const result = TestBed.runInInjectionContext(() =>
      listingOwnerGuard(
        createRouteSnapshot(),
        { url: '/pedidos/42/editar' } as RouterStateSnapshot,
      ),
    );

    expect(result instanceof Observable).toBeTrue();
    if (result instanceof Observable) {
      const decision = await firstValueFrom(result);
      expect(decision instanceof UrlTree).toBeTrue();
      if (decision instanceof UrlTree) {
        expect(TestBed.inject(Router).serializeUrl(decision)).toBe('/minha-area');
      }
    }
    expect(TestBed.inject(ToastService).messages()[0]?.type).toBe('error');
  });
});
