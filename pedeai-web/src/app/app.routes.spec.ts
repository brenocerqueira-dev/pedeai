import { routes } from './app.routes';
import { LandingPageComponent } from './pages/landing-page.component';
import { PedidosFeedPage } from './pages/pages';
import { authGuard } from './core/auth.guard';
import { guestGuard } from './core/guest.guard';
import { listingOwnerGuard } from './core/listing-owner.guard';

describe('app routes', () => {
  it('uses the landing page at the root and the public requests feed at /pedidos', () => {
    expect(routes.find((route) => route.path === '')?.component).toBe(LandingPageComponent);
    expect(routes.find((route) => route.path === 'pedidos')?.component).toBe(PedidosFeedPage);
  });

  it('keeps request creation, details, and editing on distinct routes', () => {
    const createIndex = routes.findIndex((route) => route.path === 'pedidos/novo');
    const editIndex = routes.findIndex((route) => route.path === 'pedidos/:id/editar');
    const detailsIndex = routes.findIndex((route) => route.path === 'pedidos/:id');

    expect(routes[createIndex].data?.['kind']).toBe('pedido');
    expect(routes[editIndex].data?.['edit']).toBeTrue();
    expect(createIndex).toBeLessThan(detailsIndex);
    expect(editIndex).toBeLessThan(detailsIndex);
  });

  it('protects all marketplace routes and keeps only landing and auth pages public', () => {
    const publicPaths = ['', 'login', 'cadastro'];
    const protectedPaths = [
      'pedidos',
      'pedidos/novo',
      'pedidos/:id',
      'pedidos/:id/editar',
      'anuncios',
      'anuncios/novo',
      'anuncios/:id',
      'anuncios/:id/editar',
      'minha-area',
      'notificacoes',
      'configuracoes',
    ];

    for (const path of publicPaths) {
      const route = routes.find((candidate) => candidate.path === path);
      expect(route).toBeDefined();
      if (path === '') expect(route?.canActivate).toBeUndefined();
      else expect(route?.canActivate).toContain(guestGuard);
    }

    for (const path of protectedPaths) {
      expect(routes.find((candidate) => candidate.path === path)?.canActivate).toContain(authGuard);
    }

    expect(routes.find((candidate) => candidate.path === 'pedidos/:id/editar')?.canActivate).toContain(listingOwnerGuard);
    expect(routes.find((candidate) => candidate.path === 'anuncios/:id/editar')?.canActivate).toContain(listingOwnerGuard);
  });
});
