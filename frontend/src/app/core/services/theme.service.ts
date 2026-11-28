import { Injectable, computed, effect, signal } from '@angular/core';

export type ThemePref = 'light' | 'dark' | 'system';

/**
 * Theme controller backed by signals.
 *
 * - `pref`    : the user's choice ('light' | 'dark' | 'system'), persisted in localStorage.
 * - `isDark()` : the resolved effective theme (system is resolved against `prefers-color-scheme`).
 *
 * The `<html>` element's `dark` class is kept in sync via an effect, and an inline
 * script in index.html applies the stored theme before Angular bootstraps so there
 * is no flash of the wrong theme on first paint.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly STORAGE_KEY = 'cp_theme';
  private readonly _pref = signal<ThemePref>(this.readStored());

  /** The user's preference (read-only for templates). */
  readonly pref = this._pref.asReadonly();
  /** The resolved effective theme — true when dark should be rendered. */
  readonly isDark = computed(() => this.resolve(this._pref()));

  constructor() {
    // React to OS theme changes while in 'system' mode.
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', () => {
        if (this._pref() === 'system') this._pref.set('system'); // trigger recompute
      });
    }
    // Keep the <html> dark class in sync with the resolved theme.
    effect(() => this.apply());
  }

  /** Set and persist the preference. */
  set(pref: ThemePref): void {
    this._pref.set(pref);
    try { localStorage.setItem(this.STORAGE_KEY, pref); } catch { /* ignore */ }
  }

  /** Quick toggle between light and dark (system → dark). */
  toggle(): void {
    this.set(this.isDark() ? 'light' : 'dark');
  }

  private resolve(pref: ThemePref): boolean {
    if (pref === 'system') {
      return typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : false;
    }
    return pref === 'dark';
  }

  private apply(): void {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', this.isDark());
  }

  private readStored(): ThemePref {
    try {
      const v = localStorage.getItem(this.STORAGE_KEY);
      return v === 'dark' || v === 'light' || v === 'system' ? v : 'system';
    } catch {
      return 'system';
    }
  }
}
