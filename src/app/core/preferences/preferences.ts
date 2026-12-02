import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

import { LanguageCode, defaultLanguage, languages } from '../i18n/languages';

export type ColorTheme = 'light' | 'dark';

const themeKey = 'alhirad.theme';
const languageKey = 'alhirad.language';

// Shared by every interface, before and after login. It has no Transloco dependency, so it can
// live in the initial bundle: core/i18n makes Transloco follow `language`.
// Saved per browser for now. Moving to the user account replaces read and write here, so callers
// don't change once the account-versus-device question is answered.
@Injectable({ providedIn: 'root' })
export class Preferences {
  private readonly document = inject(DOCUMENT);
  private readonly themeState = signal<ColorTheme>('light');
  private readonly languageState = signal<LanguageCode>(defaultLanguage);

  readonly theme = this.themeState.asReadonly();
  readonly language = this.languageState.asReadonly();

  // Runs once at startup, before the first render: see app.config.ts.
  restore(): void {
    const theme = this.read(themeKey);
    if (theme === 'light' || theme === 'dark') {
      this.applyTheme(theme);
    }

    const saved = this.read(languageKey);
    const language = languages.find((candidate) => candidate.code === saved)?.code;
    this.applyLanguage(language ?? defaultLanguage);
  }

  toggleTheme(): void {
    const theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.applyTheme(theme);
    this.write(themeKey, theme);
  }

  setLanguage(code: LanguageCode): void {
    this.applyLanguage(code);
    this.write(languageKey, code);
  }

  private applyTheme(theme: ColorTheme): void {
    this.themeState.set(theme);
    this.document.documentElement.setAttribute('data-bs-theme', theme);
  }

  private applyLanguage(code: LanguageCode): void {
    this.languageState.set(code);
    this.document.documentElement.lang = code;
  }

  // Storage can be blocked, for example in private browsing, and the app must still work.
  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // The choice still applies until the next reload.
    }
  }
}
