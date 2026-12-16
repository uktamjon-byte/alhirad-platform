import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

interface QuickAction {
  label: string;
  /** A full Tabler class, written as a literal so the icon checker sees it. */
  icon: string;
  /** A soft-color class, the same as the module's overview tile. */
  tone: string;
  route: string;
}

/**
 * Links to the most common tasks (13-dashboard.md, D6). Only routes that exist: the upload modal
 * has no URL, so the library action opens the page, and its label says so. Once permissions exist,
 * each action shows only to users who may perform it (D1).
 */
@Component({
  selector: 'app-dashboard-quick-actions',
  imports: [RouterLink, TranslocoPipe],
  templateUrl: './quick-actions.html',
  host: { class: 'd-block' }
})
export class QuickActions {
  protected readonly actions: readonly QuickAction[] = [
    { label: 'admin.actions.createGroup', icon: 'ti-users-group', tone: 'bg-label-success', route: '/groups/new' },
    { label: 'admin.actions.addStudent', icon: 'ti-users', tone: 'bg-label-primary', route: '/users/students/new' },
    { label: 'admin.actions.addTeacher', icon: 'ti-user', tone: 'bg-label-info', route: '/users/teachers/new' },
    { label: 'admin.actions.createTheme', icon: 'ti-category', tone: 'bg-label-warning', route: '/themes/new' },
    { label: 'dashboard.quickActions.openLibrary', icon: 'ti-books', tone: 'bg-label-danger', route: '/library' }
  ];
}
