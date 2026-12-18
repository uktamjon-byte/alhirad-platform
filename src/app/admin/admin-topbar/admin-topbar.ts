import { Component, inject, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';

import { languages } from '../../core/i18n/languages';
import { Preferences } from '../../core/preferences/preferences';
import { Access } from '../access/access';
import { AdminGreeting } from '../admin-greeting/admin-greeting';
import { mockUser } from '../admin-shell.mock';

@Component({
  selector: 'app-admin-topbar',
  imports: [AdminGreeting, NgbDropdownModule, RouterLink, TranslocoPipe],
  templateUrl: './admin-topbar.html',
  styleUrl: './admin-topbar.scss'
})
export class AdminTopbar {
  protected readonly access = inject(Access);
  protected readonly preferences = inject(Preferences);
  protected readonly languages = languages;
  protected readonly user = mockUser;

  readonly menuClick = output<void>();

  // Stub until Authentication exists.
  protected logOut(): void {}
}
