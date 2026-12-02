import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { Preferences } from '../../core/preferences/preferences';
import { mockUser } from '../shell.mock';

interface DayPart {
  scene: 'morning' | 'afternoon' | 'evening' | 'night';
  greeting: string;
  icon: string;
}

// Keys and icon classes are written in full, so the i18n and icon checkers can see them.
// Night reuses the evening greeting: "Good night" is a farewell in English.
const morning: DayPart = { scene: 'morning', greeting: 'shell.greetingMorning', icon: 'ti-sunrise' };
const afternoon: DayPart = {
  scene: 'afternoon',
  greeting: 'shell.greetingAfternoon',
  icon: 'ti-sun-high'
};
const evening: DayPart = { scene: 'evening', greeting: 'shell.greetingEvening', icon: 'ti-sunset' };
const night: DayPart = { scene: 'night', greeting: 'shell.greetingEvening', icon: 'ti-moon-stars' };

// Chrome and Edge have no Tajik date data, and silently format in the browser's own language
// instead. Where a language is missing, show the date in numbers, which need no translation.
function formatDate(date: Date, language: string): string {
  if (Intl.DateTimeFormat.supportedLocalesOf(language).length > 0) {
    return new Intl.DateTimeFormat(language, {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    }).format(date);
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${date.getFullYear()}`;
}

function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 12) {
    return morning;
  }
  if (hour >= 12 && hour < 17) {
    return afternoon;
  }
  if (hour >= 17 && hour < 22) {
    return evening;
  }
  return night;
}

@Component({
  selector: 'app-greeting',
  imports: [TranslocoPipe],
  templateUrl: './greeting.html',
  styleUrl: './greeting.scss'
})
export class Greeting {
  private readonly preferences = inject(Preferences);
  private readonly now = signal(new Date());

  protected readonly firstName = mockUser.firstName;
  protected readonly part = computed(() => dayPart(this.now().getHours()));
  protected readonly date = computed(() => formatDate(this.now(), this.preferences.language()));

  constructor() {
    // Checking every minute is enough for the greeting and the date to roll over.
    const timer = setInterval(() => this.now.set(new Date()), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
