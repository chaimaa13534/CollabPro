import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
    { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    {
        path: 'login',
        canActivate: [guestGuard],
        title: 'Connexion — CollabPro',
        loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
    },
    {
        path: 'signup',
        canActivate: [guestGuard],
        title: 'Inscription — CollabPro',
        loadComponent: () => import('./features/auth/signup/signup.component').then((m) => m.SignupComponent),
    },
    {
        path: 'dashboard',
        canActivate: [authGuard],
        title: 'Tableau de bord — CollabPro',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
        children: [
            { path: '', pathMatch: 'full', redirectTo: 'overview' },
            { path: 'overview', loadComponent: () => import('./features/dashboard/overview/overview.component').then((m) => m.OverviewComponent) },
            { path: 'profile', loadComponent: () => import('./features/dashboard/profile/profile.component').then((m) => m.ProfileComponent) },
            { path: 'users', canActivate: [adminGuard], loadComponent: () => import('./features/dashboard/users/users.component').then((m) => m.UsersComponent) },
            { path: 'settings', loadComponent: () => import('./features/dashboard/settings/settings.component').then((m) => m.SettingsComponent) },
        ],
    },
    { path: '**', redirectTo: 'dashboard' },
];