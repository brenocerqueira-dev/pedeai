import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

const THEME_KEY = 'pedeai.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  readonly darkMode = signal(localStorage.getItem(THEME_KEY) === 'dark');

  constructor() {
    this.apply();
  }

  toggle(): void {
    this.darkMode.update((dark) => !dark);
    localStorage.setItem(THEME_KEY, this.darkMode() ? 'dark' : 'light');
    this.apply();
  }

  private apply(): void {
    this.document.documentElement.dataset['theme'] = this.darkMode() ? 'dark' : 'light';
  }
}
