import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgIconComponent } from '@ng-icons/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../shared/components/toast/toast.service';

/** Cross-field validator: the password and its confirmation must match. */
function matchPassword(controlName: string, matchingName: string): ValidatorFn {
  return (group: AbstractControl) => {
    const a = group.get(controlName)?.value;
    const b = group.get(matchingName)?.value;
    return a && b && a !== b ? { mismatch: true } : null;
  };
}

/** Estimates password strength 0–4 for the inline meter. */
function score(pwd: string): number {
  let s = 0;
  if (pwd.length >= 8) s++;
  if (/[A-Z]/.test(pwd)) s++;
  if (/[0-9]/.test(pwd)) s++;
  if (/[^A-Za-z0-9]/.test(pwd)) s++;
  return s;
}

@Component({
  selector: 'app-signup',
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
          <h2 class="text-3xl font-bold leading-tight">Rejoignez la collaboration.</h2>
          <p class="mt-3 text-white/80">Créez votre compte en quelques secondes et accédez à votre espace de travail sécurisé.</p>
          <ul class="mt-8 space-y-4">
            <li class="flex items-center gap-3">
              <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15"><ng-icon name="lucideShieldCheck" size="18"></ng-icon></span>
              <span class="text-sm">Application intelligente</span>
            </li>
            <li class="flex items-center gap-3">
              <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15"><ng-icon name="lucideSparkles" size="18"></ng-icon></span>
              <span class="text-sm">Organiser votre travail en toute sécurité</span>
            </li>
            <li class="flex items-center gap-3">
              <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15"><ng-icon name="lucideUsers" size="18"></ng-icon></span>
              <span class="text-sm">Organiser votre travail en toute sécurité</span>
            </li>
          </ul>
        </div>

        <div class="relative rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur">
          <p class="text-sm text-white/80">Déjà un compte&nbsp;?</p>
          <a routerLink="/login" class="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:underline">
            Se connecter <ng-icon name="lucideArrowRight" size="14"></ng-icon>
          </a>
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
          <div class="mb-8 flex items-center gap-2.5 lg:hidden">
            <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white"><ng-icon name="lucideBoxes" size="22"></ng-icon></span>
            <span class="text-lg font-bold text-foreground">CollabPro</span>
          </div>

          <h1 class="text-2xl font-bold tracking-tight text-foreground">Créer un compte</h1>
          <p class="mt-1.5 text-sm text-muted-fg">Rejoignez CollabPro en quelques secondes.</p>

          @if (serverError()) {
            <div class="mt-5 flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/10 px-3.5 py-3 text-sm text-danger">
              <ng-icon name="lucideCircleAlert" size="18" class="mt-0.5 shrink-0"></ng-icon>
              <span>{{ serverError() }}</span>
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 space-y-4">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="cp-label" for="firstName">Prénom</label>
                <div class="relative">
                  <ng-icon name="lucideUserRound" size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg"></ng-icon>
                  <input id="firstName" formControlName="firstName" autocomplete="given-name"
                    class="cp-input cp-input-has-icon" [class.cp-error]="invalid('firstName')" placeholder="Amine" />
                </div>
                @if (invalid('firstName')) { <p class="cp-error-text"><ng-icon name="lucideCircleAlert" size="13"></ng-icon>Prénom requis.</p> }
              </div>
              <div>
                <label class="cp-label" for="lastName">Nom</label>
                <input id="lastName" formControlName="lastName" autocomplete="family-name"
                  class="cp-input" [class.cp-error]="invalid('lastName')" placeholder="Bek" />
                @if (invalid('lastName')) { <p class="cp-error-text"><ng-icon name="lucideCircleAlert" size="13"></ng-icon>Nom requis.</p> }
              </div>
            </div>

            <div>
              <label class="cp-label" for="email">Adresse e-mail</label>
              <div class="relative">
                <ng-icon name="lucideMail" size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg"></ng-icon>
                <input id="email" type="email" formControlName="email" autocomplete="email"
                  class="cp-input cp-input-has-icon" [class.cp-error]="invalid('email')" placeholder="vous@exemple.com" />
              </div>
              @if (invalid('email')) {
                <p class="cp-error-text"><ng-icon name="lucideCircleAlert" size="13"></ng-icon>{{ emailMsg() }}</p>
              }
            </div>

            <div>
              <label class="cp-label" for="password">Mot de passe</label>
              <div class="relative">
                <ng-icon name="lucideLock" size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg"></ng-icon>
                <input id="password" [type]="showPwd() ? 'text' : 'password'" formControlName="password" autocomplete="new-password"
                  class="cp-input cp-input-has-icon pr-10" [class.cp-error]="invalid('password')" placeholder="••••••••" />
                <button type="button" class="cp-btn-icon absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2"
                  (click)="showPwd.set(!showPwd())" [attr.aria-label]="showPwd() ? 'Masquer' : 'Afficher'">
                  <ng-icon [name]="showPwd() ? 'lucideEyeOff' : 'lucideEye'" size="16"></ng-icon>
                </button>
              </div>
              @if (form.value.password) {
                <div class="mt-2.5 flex gap-1.5">
                  @for (i of [0,1,2,3]; track i) {
                    <div class="h-1.5 flex-1 rounded-full transition-all duration-300" [class]="bar(i)"></div>
                  }
                </div>
                <p class="mt-1.5 text-xs font-medium" [class]="strengthLabelClass">{{ strengthLabel() }}</p>
              }
              @if (invalid('password')) { <p class="cp-error-text"><ng-icon name="lucideCircleAlert" size="13"></ng-icon>8 à 120 caractères.</p> }
            </div>

            <div>
              <label class="cp-label" for="confirm">Confirmer le mot de passe</label>
              <div class="relative">
                <ng-icon name="lucideLockKeyhole" size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg"></ng-icon>
                <input id="confirm" [type]="showPwd() ? 'text' : 'password'" formControlName="confirm" autocomplete="new-password"
                  class="cp-input cp-input-has-icon" [class.cp-error]="mismatch()" placeholder="••••••••" />
              </div>
              @if (mismatch()) { <p class="cp-error-text"><ng-icon name="lucideCircleAlert" size="13"></ng-icon>Les mots de passe ne correspondent pas.</p> }
            </div>

            <button type="submit" class="cp-btn-primary w-full" [disabled]="loading()">
              @if (loading()) {
                <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
                Création…
              } @else {
                Créer mon compte
                <ng-icon name="lucideArrowRight" size="16"></ng-icon>
              }
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-muted-fg">
            Déjà inscrit&nbsp;?
            <a routerLink="/login" class="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400">Se connecter</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class SignupComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly theme = inject(ThemeService);

  readonly showPwd = signal(false);
  readonly loading = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group(
    {
      firstName: ['', [Validators.required, Validators.maxLength(80)]],
      lastName: ['', [Validators.required, Validators.maxLength(80)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(120)]],
      confirm: ['', [Validators.required]],
    },
    { validators: matchPassword('password', 'confirm') },
  );

  invalid(field: string): boolean {
    const c = this.form.get(field);
    return !!c && c.invalid && (c.dirty || c.touched);
  }

  mismatch(): boolean {
    return Boolean(this.form.errors?.['mismatch'] && (this.form.get('confirm')?.dirty || this.form.get('confirm')?.touched));
  }

  emailMsg(): string {
    const c = this.form.get('email');
    if (c?.errors?.['required']) return 'L’e-mail est requis.';
    if (c?.errors?.['email']) return 'Adresse e-mail invalide.';
    return '';
  }

  strength(): number {
    return score(this.form.value.password ?? '');
  }

  strengthLabel(): string {
    return ['Très faible', 'Faible', 'Correct', 'Bon', 'Fort'][this.strength()];
  }

  get strengthLabelClass(): string {
    const s = this.strength();
    if (s <= 1) return 'text-danger';
    if (s === 2) return 'text-warning';
    return 'text-success';
  }

  bar(i: number): string {
    if (i >= this.strength()) return 'bg-surface-3';
    const s = this.strength();
    if (s <= 1) return 'bg-danger';
    if (s === 2) return 'bg-warning';
    return 'bg-success';
  }

  submit(): void {
    this.serverError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const { firstName, lastName, email, password } = this.form.getRawValue();
    this.auth.signup({ firstName, lastName, email, password }).subscribe({
      next: () => {
        this.loading.set(false);
        this.toast.success('Compte créé avec succès !');
        this.router.navigateByUrl('/dashboard');
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.serverError.set(this.extractError(err));
      },
    });
  }

  private extractError(err: HttpErrorResponse): string {
    if (err.status === 409) return 'Un compte existe déjà avec cet e-mail.';
    if (err.status === 0) return 'Serveur injoignable. Démarrez la stack ou ajustez proxy.conf.json.';
    if (typeof err.error === 'string' && err.error) return err.error;
    if (err.error?.message) return err.error.message;
    return 'Inscription impossible. Réessayez.';
  }
}
