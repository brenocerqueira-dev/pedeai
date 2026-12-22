import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const guestGuard: CanActivateFn = () => {
  return inject(AuthService).isAuthenticated()
    ? inject(Router).createUrlTree(['/pedidos'])
    : true;
};
