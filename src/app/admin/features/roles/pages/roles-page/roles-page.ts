import { Component, ElementRef, Injector, afterNextRender, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { map } from 'rxjs';

import { formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { Access } from '../../../../access/access';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { RoleActionEvent } from '../../components/role-actions/role-actions';
import { openRoleDialog } from '../../components/role-dialog/role-dialog';
import { RolesTable } from '../../components/roles-table/roles-table';
import { RolesToolbar } from '../../components/roles-toolbar/roles-toolbar';
import { confirmRoleDelete } from '../../data/confirm-role-delete';
import { defaultState, readState, writeState } from '../../data/roles-url';
import { isFailingSearch } from '../../data/roles.mock';
import { Role, RoleRow, RolesState, roleName } from '../../data/roles.models';
import { RolesService } from '../../data/roles.service';

/**
 * The roles list at `/roles`: system roles first, then custom ones by name. It loads every role once
 * and searches in the browser, because system role names are translated there (14-roles.md, D8).
 */
@Component({
  selector: 'app-roles-page',
  imports: [AdminPageHeader, EmptyState, RolesTable, RolesToolbar, TranslocoPipe],
  templateUrl: './roles-page.html',
  host: { class: 'd-block' }
})
export class RolesPage {
  protected readonly access = inject(Access);
  private readonly roles = inject(RolesService);
  private readonly preferences = inject(Preferences);
  private readonly transloco = inject(TranslocoService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly modal = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);
  private readonly results = viewChild.required<ElementRef<HTMLElement>>('results');

  /** The URL is the source of truth for the search and type filter. */
  protected readonly state = toSignal(this.route.queryParamMap.pipe(map(readState)), {
    requireSync: true
  });

  protected readonly items = signal<readonly Role[] | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  // Re-runs the names once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  /** The roles to show, or null before the first load. */
  protected readonly rows = computed((): readonly RoleRow[] | null => {
    this.translations();
    const items = this.items();
    if (!items) {
      return null;
    }
    const language = this.preferences.language();
    const { search, type } = this.state();
    const text = search.trim().toLocaleLowerCase();
    const matches = items
      .map((role) => ({ role, name: roleName(role, (key) => this.transloco.translate(key)) }))
      .filter(
        ({ role, name }) =>
          (type === 'all' || (type === 'system') === (role.systemKey !== null)) &&
          name.toLocaleLowerCase().includes(text)
      );
    const custom = matches
      .filter(({ role }) => !role.systemKey)
      .sort((a, b) => a.name.localeCompare(b.name, language, { sensitivity: 'base', numeric: true }));
    return [...matches.filter(({ role }) => role.systemKey), ...custom];
  });

  /** Nothing was filtered out: offer Create role rather than Clear filters. */
  protected readonly empty = computed(
    () => this.items()?.length === 0 || (this.state().type === 'custom' && !this.state().search.trim())
  );

  // Announced to screen readers after each search or filter change.
  protected readonly resultCount = computed(() => {
    const total = this.rows()?.length ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(total, language, {
      one: 'rolesPage.resultCountOne',
      few: 'rolesPage.resultCountFew',
      many: 'rolesPage.resultCountMany',
      other: 'rolesPage.resultCountOther'
    });
    return { key, count: formatNumber(total, language) };
  });

  // Review only: the mock fails for one search text, so entering and leaving it loads again.
  private readonly failing = computed(() => isFailingSearch(this.state().search));
  private requestId = 0;

  constructor() {
    effect(() => {
      this.failing();
      untracked(() => void this.load());
    });
  }

  protected onAction({ role, action }: RoleActionEvent): void {
    if (action === 'edit') {
      void this.openDialog(role);
    } else {
      void this.deleteOne(role);
    }
  }

  protected async openDialog(role?: Role): Promise<void> {
    const saved = await openRoleDialog(this.modal, this.injector, role);
    if (saved) {
      void this.load();
      this.toasts.success(role ? 'rolesPage.edit.success' : 'rolesPage.create.success', {
        name: saved.name
      });
    }
  }

  private async deleteOne(role: Role): Promise<void> {
    const language = this.preferences.language();
    const result = await confirmRoleDelete(this.dialogs, this.roles, role, language);
    if (result === 'kept') {
      return;
    }
    void this.load();
    if (result === 'deleted') {
      this.toasts.success('rolesPage.delete.success', { name: role.name });
      // The row is about to go, so focus would otherwise fall to the body.
      afterNextRender(() => this.results().nativeElement.focus({ preventScroll: true }), {
        injector: this.injector
      });
    }
  }

  // Changes replace the history entry, so typing doesn't fill it.
  protected update(changes: Partial<RolesState>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: writeState({ ...this.state(), ...changes }),
      replaceUrl: true
    });
  }

  protected clearFilters(): void {
    this.update(defaultState);
  }

  protected async load(): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const items = await this.roles.list(this.state().search);
      if (id === this.requestId) {
        this.items.set(items);
        this.failed.set(false);
      }
    } catch {
      if (id === this.requestId) {
        this.failed.set(true);
      }
    } finally {
      if (id === this.requestId) {
        this.loading.set(false);
      }
    }
  }
}
