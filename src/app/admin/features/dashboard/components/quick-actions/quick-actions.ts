import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { Access } from '../../../../access/access';

interface QuickAction {
  label: string;
  /** A full Tabler class, written as a literal so the icon checker sees it. */
  icon: string;
  /** A soft-color class, the same as the module's overview tile. */
  tone: string;
  route: string;
  /** The permission target the route needs (15-permissions.md). */
  target: string;
}

/** The most common tasks, each with the permission target it needs. */
export const quickActions: readonly QuickAction[] = [
  { label: 'admin.actions.createGroup', icon: 'ti-users-group', tone: 'bg-label-success', route: '/groups/new', target: 'groups:create' },
  { label: 'admin.actions.addStudent', icon: 'ti-users', tone: 'bg-label-primary', route: '/users/students/new', target: 'students:create' },
  { label: 'admin.actions.addTeacher', icon: 'ti-user', tone: 'bg-label-info', route: '/users/teachers/new', target: 'teachers:create' },
  { label: 'admin.actions.createTheme', icon: 'ti-category', tone: 'bg-label-warning', route: '/themes/new', target: 'themes:create' },
  { label: 'dashboard.quickActions.openLibrary', icon: 'ti-books', tone: 'bg-label-danger', route: '/library', target: 'library:view' }
];

/**
 * Links to the most common tasks (13-dashboard.md, D6). Only routes that exist: the upload modal
 * has no URL, so the library action opens the page, and its label says so. Each action shows only to
 * users who may perform it (D1).
 */
@Component({
  selector: 'app-dashboard-quick-actions',
  imports: [RouterLink, TranslocoPipe],
  templateUrl: './quick-actions.html',
  host: { class: 'd-block' }
})
export class QuickActions {
  private readonly access = inject(Access);
  /** Only what the user may do. The page leaves the card out when nothing is left. */
  protected readonly actions = computed(() =>
    quickActions.filter(({ target }) => this.access.can(target))
  );
}
