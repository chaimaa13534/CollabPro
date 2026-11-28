import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgIconComponent } from '@ng-icons/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../shared/components/toast/toast.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [ReactiveFormsModule, RouterLink, NgIconComponent],
    template: `
        <div class="flex min-h-screen bg-bg">
            <!-- Brand panel (desktop only) -->
            <div class="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 to-brand-900 p-12 text-white lg:flex">
                <div class="pointer-events-none absolute inset-0 opacity-[0.18]" style="background-image: radial-gradient(circle, rgba(255,255,255,0.55) 1px, transparent 1px); background-size: 22px 22px;"></div>

                <div class="relative flex items-center gap-2.5">
                    <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur"><ng-icon name="lucideBoxes" size="22"></ng-icon></span>
                    <span class="text-lg font-bold tracking-tight">CollabPro</span>
                </div>

                <div class="relative max-w-md">
                    <h2 class="text-3xl font-bold leading-tight">La plateforme collaborative pour vos équipes.</h2>
                    <p class="mt-3 text-white/80">Authentification JWT, gestion fine des rôles et permissions, microservices Spring Boot.</p>
                    <ul class="mt-8 space-y-4">
                        <li class="flex items-center gap-3">
                            <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15"><ng-icon name="lucideShieldCheck" size="18"></ng-icon></span>
                            <span class="text-sm">Application intelligente </span>
                        </li>
                        <li class="flex items-center gap-3">
                            <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15"><ng-icon name="lucideUsers" size="18"></ng-icon></span>
                            <span class="text-sm">Organiser votre travail en toute sécurité</span>
                        </li>
                        <li class="flex items-center gap-3">
                            <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15"><ng-icon name="lucideZap" size="18"></ng-icon></span>
                            <span class="text-sm">Organiser votre travail en toute sécurité</span>
                        </li>
                    </ul>
                </div>

                <div class="relative rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                    <div class="flex items-center gap-3">
                        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><ng-icon name="lucideSparkles" size="18"></ng-icon></span>
                        <div>
                            <p class="text-sm font-semibold">Bienvenue sur votre espace</p>
                            <p class="mt-0.5 text-xs text-white/70">Connectez-vous pour accéder à votre tableau de bord.</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Form panel -->
            <div class="relative flex w-full flex-col items-center justify-center px-4 py-10 lg:w-1/2">
                <button
                        class="cp-btn-icon absolute right-4 top-4"
                        (click)="theme.toggle()"
                        [attr.aria-label]="theme.isDark() ? 'Activer le thème clair' : 'Activer le thème sombre'"
                        [title]="theme.isDark() ? 'Thème clair' : 'Thème sombre'"
                >
                    <ng-icon [name]="theme.isDark() ? 'lucideSun' : 'lucideMoon'" size="18"></ng-icon>
                </button>

                <div class="w-full max-w-md animate-fade-in-up">
                    <!-- Mobile brand -->
                    <div class="mb-8 flex items-center gap-2.5 lg:hidden">
                        <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white"><ng-icon name="lucideBoxes" size="22"></ng-icon></span>
                        <span class="text-lg font-bold text-foreground">CollabPro</span>
                    </div>

                    <h1 class="text-2xl font-bold tracking-tight text-foreground">Connexion</h1>
                    <p class="mt-1.5 text-sm text-muted-fg">Accédez à votre espace de travail.</p>

                    @if (serverError()) {
                        <div class="mt-5 flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/10 px-3.5 py-3 text-sm text-danger">
                            <ng-icon name="lucideCircleAlert" size="18" class="mt-0.5 shrink-0"></ng-icon>
                            <span>{{ serverError() }}</span>
                        </div>
                    }

                    <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 space-y-4">
                        <div>
                            <label class="cp-label" for="email">Adresse e-mail</label>
                            <div class="relative">
                                <ng-icon name="lucideMail" size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg"></ng-icon>
                                <input id="email" type="email" formControlName="email" autocomplete="email"
                                       class="cp-input cp-input-has-icon" [class.cp-error]="invalid('email')" placeholder="vous@exemple.com" />
                            </div>
                            @if (invalid('email')) {
                                <p class="cp-error-text"><ng-icon name="lucideCircleAlert" size="13"></ng-icon>{{ msg('email') }}</p>
                            }
                        </div>

                        <div>
                            <div class="flex items-center justify-between">
                                <label class="cp-label" for="password">Mot de passe</label>
                                <a class="text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400" href="javascript:void(0)">Mot de passe oublié&nbsp;?</a>
                            </div>
                            <div class="relative">
                                <ng-icon name="lucideLock" size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg"></ng-icon>
                                <input id="password" [type]="showPwd() ? 'text' : 'password'" formControlName="password" autocomplete="current-password"
                                       class="cp-input cp-input-has-icon pr-10" [class.cp-error]="invalid('password')" placeholder="••••••••" />
                                <button type="button" class="cp-btn-icon absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2"
                                        (click)="showPwd.set(!showPwd())" [attr.aria-label]="showPwd() ? 'Masquer' : 'Afficher'">
                                    <ng-icon [name]="showPwd() ? 'lucideEyeOff' : 'lucideEye'" size="16"></ng-icon>
                                </button>
                            </div>
                            @if (invalid('password')) {
                                <p class="cp-error-text"><ng-icon name="lucideCircleAlert" size="13"></ng-icon>{{ msg('password') }}</p>
                            }
                        </div>

                        <div class="flex items-center justify-between">
                            <label class="flex items-center gap-2 text-sm text-muted-fg">
                                <input type="checkbox" formControlName="remember"
                                       class="h-4 w-4 rounded border-border text-brand-600 focus:ring-brand-500" />
                                Se souvenir de moi
                            </label>
                        </div>

                        <button type="submit" class="cp-btn-primary w-full" [disabled]="loading()">
                            @if (loading()) {
                                <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                                Connexion…
                            } @else {
                                Se connecter
                                <ng-icon name="lucideArrowRight" size="16"></ng-icon>
                            }
                        </button>
                    </form>

                    <p class="mt-6 text-center text-sm text-muted-fg">
                        Pas encore de compte&nbsp;?
                        <a routerLink="/signup" class="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">Créer un compte</a>
                    </p>
                </div>
            </div>
        </div>
    `,
})
export class LoginComponent {
    private readonly fb = inject(FormBuilder);
    private readonly auth = inject(AuthService);
    private readonly router = inject(Router);
    private readonly toast = inject(ToastService);
    readonly theme = inject(ThemeService);

    readonly showPwd = signal(false);
    readonly loading = signal(false);
    readonly serverError = signal<string | null>(null);

    readonly form = this.fb.nonNullable.group({
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(8)]],
        remember: [false],
    });

    invalid(field: string): boolean {
        const c = this.form.get(field);
        return !!c && c.invalid && (c.dirty || c.touched);
    }

    msg(field: string): string {
        const c = this.form.get(field);
        if (!c || !c.errors) return '';
        if (c.errors['required']) return field === 'email' ? 'L’e-mail est requis.' : 'Le mot de passe est requis.';
        if (c.errors['email']) return 'Adresse e-mail invalide.';
        if (c.errors['minlength']) return 'Mot de passe : 8 caractères minimum.';
        return '';
    }

    submit(): void {
        this.serverError.set(null);
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }
        this.loading.set(true);
        const { email, password } = this.form.getRawValue();
        this.auth.login({ email, password }).subscribe({
            next: (user) => {
                this.loading.set(false);
                this.toast.success(`Bienvenue, ${user.firstName} !`);
                this.router.navigateByUrl(this.redirect());
            },
            error: (err: HttpErrorResponse) => {
                this.loading.set(false);
                this.serverError.set(this.extractError(err));
            },
        });
    }

    private redirect(): string {
        const params = new URLSearchParams(window.location.search);
        const from = new URLSearchParams(window.location.hash.split('?')[1] || '').get('redirect');
        return params.get('redirect') || from || '/dashboard';
    }

    private extractError(err: HttpErrorResponse): string {
        if (err.status === 401) return 'E-mail ou mot de passe incorrect.';
        if (err.status === 0) return 'Serveur injoignable. Démarrez la stack (docker compose up) ou ajustez proxy.conf.json.';
        if (typeof err.error === 'string' && err.error) return err.error;
        if (err.error?.message) return err.error.message;
        return 'Une erreur est survenue. Réessayez.';
    }
}