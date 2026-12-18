import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { map } from 'rxjs';

import { formatDate, formatDateTime } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { Access } from '../../../../access/access';
import { Translate, targetName } from '../../../../access/permission-targets';
import {
  PermissionDetails,
  PermissionNotFoundError,
  permissionName
} from '../../../../access/permissions.models';
import { PermissionsService } from '../../../../access/permissions.service';
import { navPages } from '../../../../admin-navigation';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { roleName } from '../../../roles/data/roles.models';
import { confirmPermissionDelete } from '../../data/confirm-permission-delete';

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/** A permission's details at `/permissions/:id`. System permissions are view only. */
@Component({
  selector: 'app-permission-page',
  imports: [AdminPageHeader, EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './permission-page.html',
  styleUrl: './permission-page.scss',
  host: { class: 'd-block' }
})
export class PermissionPage {
  protected readonly access = inject(Access);
  private readonly permissions = inject(PermissionsService);
  private readonly preferences = inject(Preferences);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);

  private readonly translate: Translate = (key, params) => this.transloco.translate(key, params);

  /**
   * Follows the URL. The router reuses this component when only the id changes, so a snapshot
   * would keep showing the previous permission.
   */
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id')!)),
    { requireSync: true }
  );
  private requestId = 0;
  protected readonly loadState = signal<LoadState>('loading');
  private readonly details = signal<PermissionDetails | null>(null);

  // Re-runs the names once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  /** Everything the page shows, in the interface language. */
  protected readonly view = computed(() => {
    this.translations();
    const details = this.details();
    if (!details) {
      return null;
    }
    const { permission, roles } = details;
    const language = this.preferences.language();
    const { target, menuEntry } = permission;
    return {
      permission,
      name: permissionName(permission, this.translate),
      target: targetName(target, this.translate),
      date: formatDate(permission.updatedAt, language),
      dateTime: formatDateTime(permission.updatedAt, language),
      builtInLink: navPages.some(({ route }) => route === target.module.route),
      addedLink: menuEntry && (menuEntry.labels[language] || menuEntry.labels.en),
      roles: roles.map((role) => ({ id: role.id, name: roleName(role, this.translate) }))
    };
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.load(id));
    });
  }

  protected async load(id = this.id()): Promise<void> {
    const request = ++this.requestId;
    this.loadState.set('loading');
    this.details.set(null);
    try {
      const details = await this.permissions.get(id);
      // A reply for an id the page has since left is dropped.
      if (request === this.requestId) {
        this.details.set(details);
        this.loadState.set('ready');
      }
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof PermissionNotFoundError ? 'notFound' : 'failed');
      }
    }
  }

  protected async delete(): Promise<void> {
    const details = this.details();
    if (!details) {
      return;
    }
    const result = await confirmPermissionDelete(
      this.dialogs,
      this.permissions,
      details,
      this.preferences.language(),
      this.translate
    );
    if (result === 'deleted') {
      await this.router.navigate(['/permissions']);
      this.toasts.success('permissions.delete.success', { name: details.permission.name });
    } else if (result === 'outdated') {
      void this.load();
    }
  }
}
