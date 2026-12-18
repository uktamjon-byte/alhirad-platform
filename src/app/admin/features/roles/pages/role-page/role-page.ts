import { Component, Injector, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { map } from 'rxjs';

import { formatDate, formatDateTime, formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { Access } from '../../../../access/access';
import { PermissionsService } from '../../../../access/permissions.service';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { openRoleDialog } from '../../components/role-dialog/role-dialog';
import { RolePermissionsCard } from '../../components/role-permissions-card/role-permissions-card';
import { confirmRoleDelete } from '../../data/confirm-role-delete';
import { Role, RoleNotFoundError, roleName } from '../../data/roles.models';
import { RolesService } from '../../data/roles.service';

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/**
 * A role's details at `/roles/:id`. System roles are view only (14-roles.md, D2), except for their
 * permissions (15-permissions.md, D6).
 */
@Component({
  selector: 'app-role-page',
  imports: [AdminPageHeader, EmptyState, RolePermissionsCard, RouterLink, TranslocoPipe],
  templateUrl: './role-page.html',
  styleUrl: './role-page.scss',
  host: { class: 'd-block' }
})
export class RolePage {
  private readonly roles = inject(RolesService);
  private readonly preferences = inject(Preferences);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly modal = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);
  protected readonly access = inject(Access);
  private readonly permissions = inject(PermissionsService);

  /**
   * Follows the URL. The router reuses this component when only the id changes, so a snapshot
   * would keep showing the previous role.
   */
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id')!)),
    { requireSync: true }
  );
  private requestId = 0;
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly role = signal<Role | null>(null);

  // Re-runs the name once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());
  protected readonly name = computed(() => {
    this.translations();
    const role = this.role();
    return role && roleName(role, (key) => this.transloco.translate(key));
  });

  protected readonly userTotal = computed(() =>
    formatNumber(this.role()?.userCount ?? 0, this.preferences.language())
  );

  protected readonly updated = computed(() => {
    const role = this.role();
    const language = this.preferences.language();
    return role
      ? { date: formatDate(role.updatedAt, language), full: formatDateTime(role.updatedAt, language) }
      : null;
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
    this.role.set(null);
    try {
      const role = await this.roles.get(id);
      // A reply for an id the page has since left is dropped.
      if (request === this.requestId) {
        this.role.set(role);
        this.loadState.set('ready');
      }
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof RoleNotFoundError ? 'notFound' : 'failed');
      }
    }
  }

  protected async edit(role: Role): Promise<void> {
    const saved = await openRoleDialog(this.modal, this.injector, role);
    if (saved) {
      // Shown directly rather than loaded again, so the Edit button stays and keeps focus.
      this.role.set(saved);
      this.toasts.success('rolesPage.edit.success', { name: saved.name });
    }
  }

  protected async delete(role: Role): Promise<void> {
    const language = this.preferences.language();
    const result = await confirmRoleDelete(this.dialogs, this.roles, role, language);
    if (result === 'deleted') {
      await this.router.navigate(['/roles']);
      this.toasts.success('rolesPage.delete.success', { name: role.name });
    } else if (result === 'outdated') {
      void this.load();
    }
  }

  /** In the header too, because the card is below the fold. */
  protected canEditPermissions(role: Role): boolean {
    return this.access.can('permissions:assign') && this.permissions.canAssign(role);
  }
}
