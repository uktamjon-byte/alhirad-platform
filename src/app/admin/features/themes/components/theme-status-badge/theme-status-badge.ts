import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { ThemeStatus, statusBadges, statusLabels } from '../../data/themes.models';

// A theme's review status as a soft badge, the same in the table, the form, and the view page.
@Component({
  selector: 'app-theme-status-badge',
  imports: [TranslocoPipe],
  template: `<span class="badge" [class]="badgeClass()">{{ label() | transloco }}</span>`
})
export class ThemeStatusBadge {
  readonly status = input.required<ThemeStatus>();

  protected readonly label = computed(() => statusLabels[this.status()]);
  protected readonly badgeClass = computed(() => statusBadges[this.status()]);
}
