import { Component, inject, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';

import { languages } from '../../core/i18n/languages';
import { Preferences } from '../../core/preferences/preferences';
import { Greeting } from '../greeting/greeting';
import { mockUser } from '../shell.mock';

@Component({
  selector: 'app-topbar',
  imports: [Greeting, NgbDropdownModule, RouterLink, TranslocoPipe],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss'
})
export class Topbar {
  protected readonly preferences = inject(Preferences);
  protected readonly languages = languages;
  protected readonly user = mockUser;

  readonly menuClick = output<void>();

  // Stub until Authentication exists.
  protected logOut(): void {}
}
