import { Component, ElementRef, Injector, afterNextRender, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { map } from 'rxjs';

import { formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { Access } from '../../../../access/access';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { GroupsTable } from '../../components/groups-table/groups-table';
import { GroupsToolbar } from '../../components/groups-toolbar/groups-toolbar';
import { confirmGroupDelete } from '../../data/confirm-group-delete';
import { hasFilters, readState, writeState } from '../../data/groups-url';
import {
  GroupOptions,
  GroupListItem,
  GroupPage,
  GroupsQuery,
  pageSizes
} from '../../data/groups.models';
import { GroupsService } from '../../data/groups.service';

/** The groups list at `/groups`. */
@Component({
  selector: 'app-groups-page',
  imports: [AdminPageHeader, EmptyState, GroupsTable, GroupsToolbar, PaginatorModule, RouterLink, TranslocoPipe],
  templateUrl: './groups-page.html',
  host: { class: 'd-block' }
})
export class GroupsPage {
  protected readonly access = inject(Access);
  private readonly groups = inject(GroupsService);
  private readonly preferences = inject(Preferences);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);
  private readonly results = viewChild.required<ElementRef<HTMLElement>>('results');

  /** The URL is the source of truth for search, filters, sort, and page. */
  protected readonly state = toSignal(this.route.queryParamMap.pipe(map(readState)), {
    requireSync: true
  });
  private readonly query = computed(() => this.state(), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b)
  });

  protected readonly pageSizes = [...pageSizes];
  protected readonly options = signal<GroupOptions | null>(null);
  protected readonly result = signal<GroupPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly filtering = computed(() => hasFilters(this.state()));

  // "Showing 1–10 of 14", with numbers in the interface language.
  protected readonly range = computed(() => {
    const language = this.preferences.language();
    const { page, pageSize } = this.state();
    const total = this.result()?.total ?? 0;
    return {
      from: formatNumber(Math.min((page - 1) * pageSize + 1, total), language),
      to: formatNumber(Math.min(page * pageSize, total), language),
      total: formatNumber(total, language)
    };
  });

  // Announced to screen readers after each search or filter.
  protected readonly resultCount = computed(() => {
    const total = this.result()?.total ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(total, language, {
      one: 'groups.resultCountOne',
      few: 'groups.resultCountFew',
      many: 'groups.resultCountMany',
      other: 'groups.resultCountOther'
    });
    return { key, count: formatNumber(total, language) };
  });

  // Increased after every change, so the list loads again.
  private readonly version = signal(0);
  private requestId = 0;

  constructor() {
    void this.loadOptions();
    effect(() => {
      const query = this.query();
      this.version();
      untracked(() => void this.load(query));
    });
  }

  protected async deleteOne(group: GroupListItem): Promise<void> {
    const deleted = await confirmGroupDelete(this.dialogs, this.groups, group, this.preferences.language());
    if (deleted) {
      this.version.update((version) => version + 1);
      this.toasts.success('groups.delete.success', { name: group.name });
      // The row is gone, so focus would otherwise fall to the body.
      afterNextRender(() => this.results().nativeElement.focus({ preventScroll: true }), {
        injector: this.injector
      });
    }
  }

  protected retry(): void {
    if (!this.options()) {
      void this.loadOptions();
    }
    void this.load(this.query());
  }

  // Search, filters, sort, and page size replace the history entry, so typing doesn't fill it.
  // Page changes push one, so Back returns to them.
  protected update(changes: Partial<GroupsQuery>, replaceUrl = true): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: writeState({ ...this.state(), ...changes }),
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
    this.update({ search: '', level: null, teacher: null, page: 1 });
  }

  // If the options fail, the filters stay empty; Try again on the list loads them again.
  private async loadOptions(): Promise<void> {
    try {
      this.options.set(await this.groups.options());
    } catch {
      this.options.set(null);
    }
  }

  private async load(query: GroupsQuery): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const page = await this.groups.list(query);
      if (id !== this.requestId) {
        return;
      }
      // A page past the end, from an old link or after a delete: go to the last one.
      if (page.items.length === 0 && page.total > 0) {
        this.update({ page: Math.ceil(page.total / query.pageSize) });
        return;
      }
      this.result.set(page);
      this.failed.set(false);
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
