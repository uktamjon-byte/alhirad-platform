import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { map } from 'rxjs';

import { formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { UnsavedChanges } from '../../../../../shared/guards/unsaved-changes.guard';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { Translate, actionLabels } from '../../../../access/permission-targets';
import {
  LastManagerError,
  ModulePermissions,
  Permission,
  RolePermissions,
  permissionName
} from '../../../../access/permissions.models';
import { PermissionsService } from '../../../../access/permissions.service';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { RoleNotFoundError, roleName } from '../../data/roles.models';

type LoadState = 'loading' | 'ready' | 'allLocked' | 'notFound' | 'failed';

/**
 * Chooses a role's permissions at `/roles/:id/permissions`, system roles included (15-permissions.md,
 * D6). Nothing is saved until Save, which sends the whole set.
 */
@Component({
  selector: 'app-role-permissions-page',
  imports: [AdminPageHeader, EmptyState, IconField, InputIcon, InputText, RouterLink, TranslocoPipe],
  templateUrl: './role-permissions-page.html',
  host: { class: 'd-block' }
})
export class RolePermissionsPage implements UnsavedChanges {
  private readonly permissions = inject(PermissionsService);
  private readonly preferences = inject(Preferences);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);
  private readonly alert = viewChild<ElementRef<HTMLElement>>('alert');

  private readonly translate: Translate = (key, params) => this.transloco.translate(key, params);

  /** Follows the URL, because the router reuses this component when only the id changes. */
  protected readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id')!)),
    { requireSync: true }
  );
  private requestId = 0;
  private readonly data = signal<RolePermissions | null>(null);
  /** The ids of the ticked permissions. */
  private readonly chosen = signal<ReadonlySet<string>>(new Set());
  private saved = false;

  protected readonly loadState = signal<LoadState>('loading');
  protected readonly saving = signal(false);
  /** The message above the list, as a translation key. */
  protected readonly error = signal<string | null>(null);
  protected readonly search = signal('');
  /** Tells screen readers what changed besides the box that was clicked. */
  protected readonly announcement = signal<{ key: string; module: string } | null>(null);

  // Re-runs the names once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  protected readonly name = computed(() => {
    this.translations();
    const role = this.data()?.role;
    return role && roleName(role, this.translate);
  });

  /**
   * The modules to show. Search keeps or hides a whole module, so its select-all box always means
   * everything under it.
   */
  protected readonly blocks = computed(() => {
    this.translations();
    const data = this.data();
    const chosen = this.chosen();
    const text = this.search().trim().toLocaleLowerCase();
    return (data?.modules ?? [])
      .map((group) => {
        const { module, permissions } = group;
        const free = permissions.filter(({ id }) => !data!.locked.has(id));
        const count = free.filter(({ id }) => chosen.has(id)).length;
        return {
          group,
          name: this.translate(module.label),
          all: free.length > 0 && count === free.length,
          mixed: count > 0 && count < free.length,
          locked: free.length === 0,
          items: permissions.map((permission) => ({
            permission,
            label: this.translate(actionLabels[permission.target.action]),
            // A custom permission's own name, under what it controls.
            customName: permission.system ? null : permission.name,
            checked: chosen.has(permission.id),
            locked: data!.locked.has(permission.id)
          }))
        };
      })
      .filter(({ name, items }) =>
        [name, ...items.flatMap((item) => [item.label, item.customName ?? '', item.permission.target.id])]
          .some((value) => value.toLocaleLowerCase().includes(text))
      );
  });

  protected readonly count = computed(() => {
    const language = this.preferences.language();
    const total = (this.data()?.modules ?? []).flatMap(({ permissions }) => permissions).length;
    return {
      count: formatNumber(this.chosen().size, language),
      total: formatNumber(total, language)
    };
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.load(id));
    });
  }

  canLeave(): boolean | Promise<boolean> {
    if (this.saved) {
      return true;
    }
    if (this.saving()) {
      return false;
    }
    return !this.changed() || this.dialogs.confirmDiscard();
  }

  protected async load(id = this.id()): Promise<void> {
    const request = ++this.requestId;
    this.saved = false;
    this.error.set(null);
    this.loadState.set('loading');
    this.data.set(null);
    this.chosen.set(new Set());
    try {
      const data = await this.permissions.forRole(id);
      // A reply for a role the page has since left is dropped.
      if (request !== this.requestId) {
        return;
      }
      this.data.set(data);
      this.chosen.set(data.granted);
      const total = data.modules.flatMap(({ permissions }) => permissions).length;
      this.loadState.set(data.locked.size === total ? 'allLocked' : 'ready');
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof RoleNotFoundError ? 'notFound' : 'failed');
      }
    }
  }

  /** An action needs its page: ticking one adds the page, and clearing the page clears them (D8). */
  protected toggle({ module, permissions }: ModulePermissions, permission: Permission, checked: boolean): void {
    const next = new Set(this.chosen());
    let announcement: string | null = null;
    if (checked) {
      next.add(permission.id);
      const page = permissions.find(({ target }) => target.action === 'view');
      if (page && !next.has(page.id)) {
        next.add(page.id);
        announcement = 'rolesPage.permissions.pageAdded';
      }
    } else {
      next.delete(permission.id);
      if (permission.target.action === 'view') {
        const actions = permissions.filter(({ id }) => next.has(id));
        actions.forEach(({ id }) => next.delete(id));
        announcement = actions.length > 0 ? 'rolesPage.permissions.actionsRemoved' : null;
      }
    }
    this.chosen.set(next);
    this.announcement.set(announcement ? { key: announcement, module: this.translate(module.label) } : null);
  }

  protected toggleAll({ permissions }: ModulePermissions, checked: boolean): void {
    const next = new Set(this.chosen());
    for (const { id } of permissions) {
      if (!checked) {
        next.delete(id);
      } else if (!this.data()?.locked.has(id)) {
        next.add(id);
      }
    }
    this.chosen.set(next);
    this.announcement.set(null);
  }

  protected async save(): Promise<void> {
    const data = this.data();
    if (!data || this.saving()) {
      return;
    }
    const name = this.name() ?? '';
    const lost = data.modules
      .flatMap(({ permissions }) => permissions)
      .filter(({ id }) => data.granted.has(id) && !this.chosen().has(id));
    if (data.own && lost.length > 0) {
      const confirmed = await this.dialogs.confirm({
        title: 'rolesPage.permissions.ownTitle',
        message: 'rolesPage.permissions.ownMessage',
        params: { list: lost.map((item) => permissionName(item, this.translate)).join(', ') },
        confirmLabel: 'common.save',
        tone: 'danger'
      });
      if (!confirmed) {
        return;
      }
    }
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.permissions.setForRole(data.role.id, [...this.chosen()]);
      this.saved = true;
      await this.router.navigate(['/roles', data.role.id]);
      this.toasts.success('rolesPage.permissions.success', { name });
    } catch (error) {
      this.saving.set(false);
      this.error.set(
        error instanceof LastManagerError ? 'rolesPage.permissions.lastManager' : 'common.errors.saveFailed'
      );
      // The list is long, and Save is at its end, so bring the message into view.
      afterNextRender(() => this.alert()?.nativeElement.focus(), { injector: this.injector });
    }
  }

  private changed(): boolean {
    const granted = this.data()?.granted ?? new Set();
    const chosen = this.chosen();
    return granted.size !== chosen.size || [...chosen].some((id) => !granted.has(id));
  }
}
