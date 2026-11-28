import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Routes that must NOT receive an Authorization header, and must NOT trigger refresh. */
const PUBLIC = ['/auth/login', '/auth/signup', '/auth/refresh'];

function isPublic(url: string): boolean {
  return PUBLIC.some((p) => url.includes(p));
}

/**
 * Attaches the Bearer access token to outgoing requests and transparently
 * refreshes it once on a 401, retrying the original request. If the refresh
 * fails, the user is logged out and sent back to the login page.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const token = auth.accessToken();
  let authedReq = req;
  if (token && !isPublic(req.url)) {
    authedReq = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(authedReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const shouldRefresh =
        error.status === 401 && !isPublic(req.url) && auth.isLoggedIn();
      if (!shouldRefresh) {
        return throwError(() => error);
      }
      // Attempt a single token refresh, then retry the original request.
      return auth.refresh().pipe(
        switchMap(() => {
          const fresh = auth.accessToken();
          const retried = fresh
            ? req.clone({ setHeaders: { Authorization: `Bearer ${fresh}` } })
            : req;
          return next(retried);
        }),
        catchError(() => {
          auth.logout();
          void router.navigate(['/login']);
          return throwError(() => error);
        }),
      );
    }),
  );
};
