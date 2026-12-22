import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AnunciosService } from '../services/anuncios.service';
import { AuthService } from '../services/auth.service';
import { PedidosService } from '../services/pedidos.service';
import { ToastService } from '../services/toast.service';

export const listingOwnerGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);
  const userId = auth.getCurrentUser()?.usuarioId;
  const id = Number(route.paramMap.get('id'));

  if (!userId || !Number.isInteger(id) || id < 1) {
    toast.show('error', 'Não foi possível validar a autoria deste item.');
    return router.createUrlTree(['/minha-area']);
  }

  const isPedido = route.data['kind'] === 'pedido';
  const authorizeOwner = (ownerId: number | undefined) => {
    if (ownerId === userId) return true;
    toast.show('error', 'Você não tem permissão para editar este item.');
    return router.createUrlTree(['/minha-area']);
  };
  const handleFailure = (error: unknown) => {
    if (error instanceof HttpErrorResponse && error.status === 401) {
      return of(router.createUrlTree(['/login']));
    }
    toast.show('error', 'Não foi possível validar a autoria deste item.');
    return of(router.createUrlTree(['/minha-area']));
  };

  if (isPedido) {
    return inject(PedidosService).obter(id).pipe(
      map((pedido) => authorizeOwner(pedido.compradorId)),
      catchError(handleFailure),
    );
  }

  return inject(AnunciosService).obter(id).pipe(
    map((anuncio) => authorizeOwner(anuncio.vendedorId)),
    catchError(handleFailure),
  );
};
