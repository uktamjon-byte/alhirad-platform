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
import { ThemesTable } from '../../components/themes-table/themes-table';
import { ThemesToolbar } from '../../components/themes-toolbar/themes-toolbar';
import { confirmThemeDelete } from '../../data/confirm-theme-delete';
import { hasFilters, readState, writeState } from '../../data/themes-url';
import { Theme, ThemePage, ThemesQuery, pageSizes } from '../../data/themes.models';
import { ThemesService } from '../../data/themes.service';

@Component({
  selector: 'app-themes-page',
  imports: [
    AdminPageHeader,
    EmptyState,
    PaginatorModule,
    RouterLink,
    ThemesTable,
    ThemesToolbar,
    TranslocoPipe
  ],
  templateUrl: './themes-page.html',
  host: { class: 'd-block' }
})
export class ThemesPage {
  protected readonly access = inject(Access);
  private readonly themes = inject(ThemesService);
  private readonly preferences = inject(Preferences);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);
  private readonly results = viewChild.required<ElementRef<HTMLElement>>('results');

  /** The URL is the source of truth for search, filter, sort, and page. */
  protected readonly state = toSignal(this.route.queryParamMap.pipe(map(readState)), {
    requireSync: true
  });
  private readonly query = computed(() => this.state(), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b)
  });

  protected readonly pageSizes = [...pageSizes];
  protected readonly result = signal<ThemePage | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly filtering = computed(() => hasFilters(this.state()));

  // "Showing 1–10 of 15", with numbers in the interface language.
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
      one: 'themes.resultCountOne',
      few: 'themes.resultCountFew',
      many: 'themes.resultCountMany',
      other: 'themes.resultCountOther'
    });
    return { key, count: formatNumber(total, language) };
  });

  // Increased after every change, so the list loads again.
  private readonly version = signal(0);
  private requestId = 0;

  constructor() {
    effect(() => {
      const query = this.query();
      this.version();
      untracked(() => void this.load(query));
    });
  }

  protected async deleteOne(theme: Theme): Promise<void> {
    const deleted = await confirmThemeDelete(this.dialogs, this.themes, theme);
    if (deleted) {
      this.version.update((version) => version + 1);
      this.toasts.success('themes.delete.success', { name: theme.title });
      // The row is gone, so focus would otherwise fall to the body.
      afterNextRender(() => this.results().nativeElement.focus({ preventScroll: true }), {
        injector: this.injector
      });
    }
  }

  protected retry(): void {
    void this.load(this.query());
  }

  // Search, filter, sort, and page size replace the history entry, so typing doesn't fill it.
  // Page changes push one, so Back returns to them.
  protected update(changes: Partial<ThemesQuery>, replaceUrl = true): void {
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
    this.update({ search: '', category: null, status: null, page: 1 });
  }

  private async load(query: ThemesQuery): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const page = await this.themes.list(query);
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
