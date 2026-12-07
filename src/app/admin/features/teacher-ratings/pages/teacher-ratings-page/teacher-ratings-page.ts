import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { map } from 'rxjs';

import { formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { TeachersTable } from '../../components/teachers-table/teachers-table';
import { TeachersToolbar } from '../../components/teachers-toolbar/teachers-toolbar';
import { readTeachersState, writeTeachersState } from '../../data/teacher-ratings-url';
import {
  Page,
  TeacherRatingSummary,
  TeachersQuery,
  pageSizes
} from '../../data/teacher-ratings.models';
import { TeacherRatingsService } from '../../data/teacher-ratings.service';

/** Every teacher with their student ratings summarized, at `/teacher-ratings`. Read-only. */
@Component({
  selector: 'app-teacher-ratings-page',
  imports: [AdminPageHeader, EmptyState, PaginatorModule, TeachersTable, TeachersToolbar, TranslocoPipe],
  templateUrl: './teacher-ratings-page.html',
  host: { class: 'd-block' }
})
export class TeacherRatingsPage {
  private readonly ratings = inject(TeacherRatingsService);
  private readonly preferences = inject(Preferences);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  /** The URL is the source of truth for search, sort, and page. */
  protected readonly state = toSignal(this.route.queryParamMap.pipe(map(readTeachersState)), {
    requireSync: true
  });
  private readonly query = computed(() => this.state(), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b)
  });

  protected readonly pageSizes = [...pageSizes];
  protected readonly result = signal<Page<TeacherRatingSummary> | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly searching = computed(() => this.state().search.trim() !== '');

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

  // Announced to screen readers after each search.
  protected readonly resultCount = computed(() => {
    const total = this.result()?.total ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(total, language, {
      one: 'teacherRatings.resultCountOne',
      few: 'teacherRatings.resultCountFew',
      many: 'teacherRatings.resultCountMany',
      other: 'teacherRatings.resultCountOther'
    });
    return { key, count: formatNumber(total, language) };
  });

  private requestId = 0;

  constructor() {
    effect(() => {
      const query = this.query();
      untracked(() => void this.load(query));
    });
  }

  protected retry(): void {
    void this.load(this.query());
  }

  // Search, sort, and page size replace the history entry, so typing doesn't fill it. Page changes
  // push one, so Back returns to them.
  protected update(changes: Partial<TeachersQuery>, replaceUrl = true): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: writeTeachersState({ ...this.state(), ...changes }),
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

  protected clearSearch(): void {
    this.update({ search: '', page: 1 });
  }

  private async load(query: TeachersQuery): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const page = await this.ratings.listTeachers(query);
      if (id !== this.requestId) {
        return;
      }
      // A page past the end, from an old link: go to the last one.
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
