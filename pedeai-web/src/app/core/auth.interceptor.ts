import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

const IBGE_HOST = 'servicodados.ibge.gov.br';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const origin = globalThis.location?.origin ?? 'http://localhost';
  const requestUrl = new URL(request.url, origin);
  if (requestUrl.hostname === IBGE_HOST) {
    return next(request.headers.has('Authorization')
      ? request.clone({ headers: request.headers.delete('Authorization') })
      : request);
  }

  const apiUrl = new URL(environment.apiUrl, origin);
  const apiPath = apiUrl.pathname.replace(/\/+$/, '');
  const isApiRequest = requestUrl.origin === apiUrl.origin &&
    (requestUrl.pathname === apiPath || requestUrl.pathname.startsWith(`${apiPath}/`));
  if (!isApiRequest) {
    return next(request.headers.has('Authorization')
      ? request.clone({ headers: request.headers.delete('Authorization') })
      : request);
  }

  const auth = inject(AuthService);
  const token = auth.getAccessToken();
  const router = inject(Router);
  const toast = inject(ToastService);
  const authorizedRequest = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && token) {
        auth.logout();
        toast.show('warning', 'Sua sessão expirou. Faça login novamente.');
        void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      } else if (isApiRequest && error instanceof HttpErrorResponse && error.status === 403) {
        toast.show('error', 'Acesso negado. Você não tem permissão para esta ação.');
      }
      return throwError(() => error);
    }),
  );
};
