import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, SignupRequest, User } from '../models/user.model';

const ACCESS_KEY = 'cp_access_token';
const REFRESH_KEY = 'cp_refresh_token';

/**
 * Central authentication state, backed by Angular signals.
 * Tokens are persisted in localStorage so a page refresh keeps the session.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
    private http = inject(HttpClient);
    private router = inject(Router);
    private readonly base = `${environment.apiUrl}/auth`;

    private readonly _accessToken = signal<string | null>(localStorage.getItem(ACCESS_KEY));
    private readonly _refreshToken = signal<string | null>(localStorage.getItem(REFRESH_KEY));
    private readonly _currentUser = signal<User | null>(null);

    /** Read-only views for templates. */
    readonly accessToken = this._accessToken.asReadonly();
    readonly currentUser = this._currentUser.asReadonly();
    readonly isLoggedIn = computed(() => !!this._accessToken());
    /** True when the signed-in user holds ROLE_ADMIN (admin-only routes/links). */
    readonly isAdmin = computed(() => this._currentUser()?.roles?.includes('ROLE_ADMIN') ?? false);

    /** POST /api/auth/login — stores tokens then loads the user profile. */
    login(req: LoginRequest): Observable<User> {
        return this.http
            .post<AuthResponse>(`${this.base}/login`, req)
            .pipe(tap((res) => this.storeTokens(res)), switchMap(() => this.me()));
    }

    /** POST /api/auth/signup — stores tokens (caller navigates afterwards). */
    signup(req: SignupRequest): Observable<AuthResponse> {
        return this.http
            .post<AuthResponse>(`${this.base}/signup`, req)
            .pipe(tap((res) => this.storeTokens(res)));
    }

    /** GET /api/auth/me — hydrates currentUser from the server. */
    me(): Observable<User> {
        return this.http.get<User>(`${this.base}/me`).pipe(tap((u) => this._currentUser.set(u)));
    }

    /**
     * GET /api/users — admin-only directory. Returns every account with its
     * roles and permissions. A non-admin bearer receives a 403 from the gateway;
     * callers should only invoke this when {@link isAdmin} is true.
     */
    listUsers(): Observable<User[]> {
        return this.http.get<User[]>(`${environment.apiUrl}/users`);
    }

    /** POST /api/auth/refresh — exchanges the refresh token for a new access token. */
    refresh(): Observable<AuthResponse> {
        const refreshToken = this._refreshToken();
        if (!refreshToken) {
            return throwError(() => new Error('No refresh token'));
        }
        return this.http
            .post<AuthResponse>(`${this.base}/refresh`, { refreshToken })
            .pipe(tap((res) => this.storeTokens(res)));
    }

    /** Used by the auth guard to load the profile lazily on first protected navigation. */
    loadMeIfLoggedIn(): void {
        if (this.isLoggedIn() && !this._currentUser()) {
            this.me().subscribe({ error: () => this.logout() });
        }
    }

    logout(): void {
        this._accessToken.set(null);
        this._refreshToken.set(null);
        this._currentUser.set(null);
        localStorage.removeItem(ACCESS_KEY);
        localStorage.removeItem(REFRESH_KEY);
        this.router.navigate(['/login']);
    }

    /** Initials for the avatar bubble, e.g. "Amine Bek" -> "AB". */
    initials(): string {
        const u = this._currentUser();
        if (!u) return '?';
        return `${u.firstName.charAt(0)}${u.lastName.charAt(0)}`.toUpperCase();
    }

    fullName(): string {
        const u = this._currentUser();
        return u ? `${u.firstName} ${u.lastName}` : 'Utilisateur';
    }

    private storeTokens(res: AuthResponse): void {
        this._accessToken.set(res.accessToken);
        this._refreshToken.set(res.refreshToken);
        localStorage.setItem(ACCESS_KEY, res.accessToken);
        localStorage.setItem(REFRESH_KEY, res.refreshToken);
    }
}