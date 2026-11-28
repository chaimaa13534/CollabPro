import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Blocks access to protected routes when not authenticated. */
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login'], {
      queryParams: { redirect: state.url },
    });
  }

  // Load the profile once, lazily, on the first protected navigation.
  if (!auth.currentUser()) {
    auth.me().subscribe({ error: () => auth.logout() });
  }
  return true;
};
