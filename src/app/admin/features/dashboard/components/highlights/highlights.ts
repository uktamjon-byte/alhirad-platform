import { Component, computed, effect, inject, signal } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { formatDate, formatDecimal, formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Access } from '../../../../access/access';
import { DashboardHighlights } from '../../data/dashboard.models';
import { DashboardService } from '../../data/dashboard.service';
import { prefersReducedMotion } from '../../reduced-motion';

type LoadState = 'loading' | 'ready' | 'failed';

interface Slide {
  id: string;
  /** A full Tabler class, written as a literal so the icon checker sees it. */
  icon: string;
  /** Absent on the "everything is up to date" slide. */
  value?: string;
  title: string;
  /** A translation key, with its parameters. */
  text: string;
  params?: Record<string, string>;
  action?: { label: string; route: string; queryParams?: Params };
}

/** Milliseconds between slides (D9). */
const slideInterval = 7000;

/**
 * The Highlights carousel (13-dashboard.md, D9): what needs attention, one slide at a time. Slides
 * with nothing to report, or about a module the user can't open, are left out. The rating slide is never for teachers (§B.12).
 *
 * Not NgbCarousel: its template has `i18n` markers, which add Angular's 19 kB i18n runtime to the
 * initial bundle, and its labels are English only.
 */
@Component({
  selector: 'app-dashboard-highlights',
  imports: [EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './highlights.html',
  styleUrl: './highlights.scss',
  host: { class: 'd-block' }
})
export class Highlights {
  private readonly access = inject(Access);
  private readonly service = inject(DashboardService);
  private readonly preferences = inject(Preferences);

  protected readonly state = signal<LoadState>('loading');
  protected readonly refreshing = signal(false);
  private readonly highlights = signal<DashboardHighlights | null>(null);

  /** The Pause button. Hover and keyboard focus also hold the slides, without changing it. */
  protected readonly paused = signal(prefersReducedMotion());
  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);

  private readonly position = signal(0);
  /** A refresh can return fewer slides, so the position is kept in range. */
  protected readonly active = computed(() => Math.min(this.position(), this.slides().length - 1));

  protected readonly slides = computed((): Slide[] => {
    const data = this.highlights();
    if (!data) {
      return [];
    }
    const language = this.preferences.language();
    const slides: Slide[] = [];

    const can = (target: string) => this.access.can(target);

    if (data.themesAwaitingReview > 0 && data.oldestWaitingSince && can('themes:view')) {
      slides.push({
        id: 'highlight-review',
        icon: 'ti-checklist',
        value: formatNumber(data.themesAwaitingReview, language),
        title: 'dashboard.highlights.reviewTitle',
        text: 'dashboard.highlights.reviewText',
        params: { date: formatDate(data.oldestWaitingSince, language) },
        action: {
          label: 'dashboard.highlights.reviewAction',
          route: '/themes',
          queryParams: { status: 'pending' }
        }
      });
    }

    const teachers = formatNumber(data.teachersWithoutGroups, language);
    if (data.studentsWithoutGroup > 0 && can('students:view')) {
      slides.push({
        id: 'highlight-groups',
        icon: 'ti-users-group',
        value: formatNumber(data.studentsWithoutGroup, language),
        title: 'dashboard.highlights.studentsTitle',
        text:
          data.teachersWithoutGroups > 0
            ? 'dashboard.highlights.teachersText'
            : 'dashboard.overview.allTeachersHaveGroups',
        params: { count: teachers },
        action: {
          label: 'dashboard.highlights.studentsAction',
          route: '/users/students',
          queryParams: { group: 'none' }
        }
      });
    } else if (data.teachersWithoutGroups > 0 && can('teachers:view')) {
      slides.push({
        id: 'highlight-groups',
        icon: 'ti-users-group',
        value: teachers,
        title: 'dashboard.highlights.teachersTitle',
        text: 'dashboard.overview.allStudentsGrouped',
        action: {
          label: 'dashboard.highlights.teachersAction',
          route: '/users/teachers',
          queryParams: { groups: 'none' }
        }
      });
    }

    if (data.averageScore !== null && can('teacherRatings:view')) {
      slides.push({
        id: 'highlight-rating',
        icon: 'ti-star',
        value: formatDecimal(data.averageScore, language),
        title: 'dashboard.highlights.ratingTitle',
        text: 'dashboard.highlights.ratingText',
        params: { count: formatNumber(data.ratingCount, language) },
        action: { label: 'dashboard.highlights.ratingAction', route: '/teacher-ratings' }
      });
    }

    if (slides.length === 0) {
      slides.push({
        id: 'highlight-clear',
        icon: 'ti-circle-check',
        title: 'dashboard.highlights.clearTitle',
        text: 'dashboard.highlights.clearText'
      });
    }
    return slides;
  });

  constructor() {
    // Reading active() restarts the wait after every change, so a chosen slide gets its full time.
    effect((onCleanup) => {
      const next = this.active() + 1;
      if (this.paused() || this.hovered() || this.focused() || this.slides().length < 2) {
        return;
      }
      const timer = setTimeout(() => this.show(next), slideInterval);
      onCleanup(() => clearTimeout(timer));
    });
    void this.load();
  }

  /** Shows a slide, wrapping around at both ends. */
  protected show(index: number): void {
    const count = this.slides().length;
    this.position.set((index + count) % count);
  }

  /** Only keyboard focus holds the slides: a clicked button keeps focus after the mouse leaves. */
  protected onFocusIn(event: FocusEvent): void {
    this.focused.set((event.target as Element).matches(':focus-visible'));
  }

  /** Loads or refreshes the slides. Never rejects: a failure shows this widget's error state. */
  async load(): Promise<void> {
    if (this.highlights()) {
      this.refreshing.set(true);
    } else {
      this.state.set('loading');
    }
    try {
      this.highlights.set(await this.service.highlights());
      this.state.set('ready');
    } catch {
      this.highlights.set(null);
      this.state.set('failed');
    } finally {
      this.refreshing.set(false);
    }
  }
}
