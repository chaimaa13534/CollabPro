import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

type GuardResult = boolean | UrlTree | Observable<boolean | UrlTree>;

/**
 * Restricts a route to {@code ROLE_ADMIN}. Composes with {@link authGuard}
 * (which already gates the parent {@code /dashboard} route for authentication):
 * if the profile is already loaded the check is synchronous, otherwise we wait
 * for {@code GET /api/auth/me} to resolve before deciding, so a hard refresh on
 * an admin route still works.
 *
 * <p>Non-admins are redirected to the overview instead of seeing a 403 page.
 */
export const adminGuard: CanActivateFn = (route, state): GuardResult => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const deny = (): UrlTree => router.createUrlTree(['/dashboard/overview']);

    if (!auth.isLoggedIn()) {
        return router.createUrlTree(['/login'], { queryParams: { redirect: state.url } });
    }

    if (auth.currentUser()) {
        return auth.isAdmin() || deny();
    }

    // Profile not hydrated yet: load it, then evaluate the role.
    return auth.me().pipe(
        map(() => auth.isAdmin()),
        catchError(() => of(false)),
        map((ok) => ok || deny()),
    );
};