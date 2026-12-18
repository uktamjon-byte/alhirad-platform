import { Component, ElementRef, Injector, afterNextRender, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { map } from 'rxjs';

import { formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { Access } from '../../../../access/access';
import { Translate } from '../../../../access/permission-targets';
import { isFailingSearch } from '../../../../access/permissions.mock';
import { PermissionDetails, permissionName } from '../../../../access/permissions.models';
import { PermissionsService } from '../../../../access/permissions.service';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import {
  PermissionRow,
  PermissionsTable
} from '../../components/permissions-table/permissions-table';
import { PermissionsToolbar } from '../../components/permissions-toolbar/permissions-toolbar';
import { confirmPermissionDelete } from '../../data/confirm-permission-delete';
import {
  PermissionsState,
  defaultState,
  pageSizes,
  readState,
  writeState
} from '../../data/permissions-url';

/**
 * The permissions list at `/permissions`, grouped by module. It loads every permission once, then
 * searches and pages in the browser, because system names are translated there (15-permissions.md).
 */
@Component({
  selector: 'app-permissions-page',
  imports: [
    AdminPageHeader,
    EmptyState,
    PaginatorModule,
    PermissionsTable,
    PermissionsToolbar,
    RouterLink,
    TranslocoPipe
  ],
  templateUrl: './permissions-page.html',
  host: { class: 'd-block' }
})
export class PermissionsPage {
  protected readonly access = inject(Access);
  private readonly permissions = inject(PermissionsService);
  private readonly preferences = inject(Preferences);
  private readonly transloco = inject(TranslocoService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);
  private readonly results = viewChild.required<ElementRef<HTMLElement>>('results');

  private readonly translate: Translate = (key, params) => this.transloco.translate(key, params);

  /** The URL is the source of truth for the search and filters. */
  protected readonly state = toSignal(this.route.queryParamMap.pipe(map(readState)), {
    requireSync: true
  });

  protected readonly items = signal<readonly PermissionDetails[] | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  // Re-runs the names once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  /** The permissions to show, or null before the first load. */
  protected readonly rows = computed((): readonly PermissionRow[] | null => {
    this.translations();
    const { search, module, action } = this.state();
    const text = search.trim().toLocaleLowerCase();
    return (
      this.items()
        ?.map((item) => ({
          ...item,
          name: permissionName(item.permission, this.translate),
          moduleId: item.permission.target.module.id
        }))
        .filter(
          ({ permission: { target }, name }) =>
            (!module || target.module.id === module) &&
            (!action || target.action === action) &&
            (name.toLocaleLowerCase().includes(text) ||
              target.id.toLocaleLowerCase().includes(text))
        ) ?? null
    );
  });

  protected readonly pageSizes = [...pageSizes];

  /** The current page of `rows`. A module split across pages repeats its heading. */
  protected readonly pageRows = computed(() => {
    const { page, pageSize } = this.state();
    const start = (page - 1) * pageSize;
    return this.rows()?.slice(start, start + pageSize) ?? [];
  });

  // "Showing 1–10 of 38", with numbers in the interface language.
  protected readonly range = computed(() => {
    const language = this.preferences.language();
    const { page, pageSize } = this.state();
    const total = this.rows()?.length ?? 0;
    return {
      from: formatNumber(Math.min((page - 1) * pageSize + 1, total), language),
      to: formatNumber(Math.min(page * pageSize, total), language),
      total: formatNumber(total, language)
    };
  });

  // Announced to screen readers after each search or filter change.
  protected readonly resultCount = computed(() => {
    const total = this.rows()?.length ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(total, language, {
      one: 'permissions.resultCountOne',
      few: 'permissions.resultCountFew',
      many: 'permissions.resultCountMany',
      other: 'permissions.resultCountOther'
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
    // A page past the end, from an old link or after a delete: go to the last one.
    effect(() => {
      const total = this.rows()?.length ?? 0;
      const { page, pageSize } = this.state();
      if (total > 0 && page > 1 && (page - 1) * pageSize >= total) {
        untracked(() => this.update({ page: Math.ceil(total / pageSize) }));
      }
    });
  }

  protected async delete(row: PermissionRow): Promise<void> {
    const result = await confirmPermissionDelete(
      this.dialogs,
      this.permissions,
      row,
      this.preferences.language(),
      this.translate
    );
    if (result === 'kept') {
      return;
    }
    void this.load();
    if (result === 'deleted') {
      this.toasts.success('permissions.delete.success', { name: row.name });
      // The row is about to go, so focus would otherwise fall to the body.
      afterNextRender(() => this.results().nativeElement.focus({ preventScroll: true }), {
        injector: this.injector
      });
    }
  }

  /**
   * Search and filter changes go back to page 1, and replace the history entry, so typing doesn't
   * fill it. Page changes are new entries, so Back returns to the previous page.
   */
  protected update(changes: Partial<PermissionsState>, replaceUrl = true): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: writeState({ ...this.state(), page: 1, ...changes }),
      replaceUrl
    });
  }

  protected onPageChange(event: PaginatorState): void {
    const pageSize = pageSizes.find((candidate) => candidate === event.rows) ?? this.state().pageSize;
    if (pageSize !== this.state().pageSize) {
      this.update({ pageSize, page: 1 });
    } else {
      this.update({ page: (event.page ?? 0) + 1 }, false);
    }
  }

  protected clearFilters(): void {
    this.update({ ...defaultState, pageSize: this.state().pageSize });
  }

  protected async load(): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const items = await this.permissions.list(this.state().search);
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
