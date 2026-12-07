import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { map } from 'rxjs';

import { formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { RatingSummary } from '../../components/rating-summary/rating-summary';
import { RatingsTable } from '../../components/ratings-table/ratings-table';
import { RatingsToolbar } from '../../components/ratings-toolbar/ratings-toolbar';
import {
  hasRatingFilters,
  readRatingsState,
  writeRatingsState
} from '../../data/teacher-ratings-url';
import {
  Page,
  RatingsQuery,
  TeacherNotFoundError,
  TeacherRating,
  TeacherRatingSummary,
  pageSizes
} from '../../data/teacher-ratings.models';
import { TeacherRatingsService } from '../../data/teacher-ratings.service';

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/** One teacher's student ratings at `teacher-ratings/:teacherId`: the summary and every rating. */
@Component({
  selector: 'app-teacher-page',
  imports: [
    AdminPageHeader,
    EmptyState,
    PaginatorModule,
    RatingSummary,
    RatingsTable,
    RatingsToolbar,
    RouterLink,
    TranslocoPipe
  ],
  templateUrl: './teacher-page.html',
  host: { class: 'd-block' }
})
export class TeacherPage {
  private readonly ratings = inject(TeacherRatingsService);
  private readonly preferences = inject(Preferences);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly teacherId = this.route.snapshot.paramMap.get('teacherId')!;

  // The teacher and their summary.
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly summary = signal<TeacherRatingSummary | null>(null);

  /** The URL is the source of truth for the feedback filters, sort, and page. */
  protected readonly state = toSignal(this.route.queryParamMap.pipe(map(readRatingsState)), {
    requireSync: true
  });
  private readonly query = computed(() => this.state(), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b)
  });

  // The feedback list.
  protected readonly pageSizes = [...pageSizes];
  protected readonly result = signal<Page<TeacherRating> | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly filtering = computed(() => hasRatingFilters(this.state()));

  // "Showing 1–10 of 23", with numbers in the interface language.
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

  // Announced to screen readers after each filter change.
  protected readonly resultCount = computed(() => {
    const total = this.result()?.total ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(total, language, {
      one: 'teacherRatings.feedback.resultCountOne',
      few: 'teacherRatings.feedback.resultCountFew',
      many: 'teacherRatings.feedback.resultCountMany',
      other: 'teacherRatings.feedback.resultCountOther'
    });
    return { key, count: formatNumber(total, language) };
  });

  private requestId = 0;

  constructor() {
    void this.loadSummary();
    effect(() => {
      const query = this.query();
      untracked(() => void this.loadRatings(query));
    });
  }

  /** Try again from the page-level error: both parts load again. */
  protected retryAll(): void {
    void this.loadSummary();
    void this.loadRatings(this.query());
  }

  protected retryRatings(): void {
    void this.loadRatings(this.query());
  }

  // Filters and page size replace the history entry. Page changes push one, so Back returns to them.
  protected update(changes: Partial<RatingsQuery>, replaceUrl = true): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: writeRatingsState({ ...this.state(), ...changes }),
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
    this.update({ score: null, comments: 'all', page: 1 });
  }

  private async loadSummary(): Promise<void> {
    this.loadState.set('loading');
    try {
      this.summary.set(await this.ratings.getSummary(this.teacherId));
      this.loadState.set('ready');
    } catch (error) {
      this.loadState.set(error instanceof TeacherNotFoundError ? 'notFound' : 'failed');
    }
  }

  private async loadRatings(query: RatingsQuery): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const page = await this.ratings.listRatings(this.teacherId, query);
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
      // An unknown teacher is shown by the summary's not-found state.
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
