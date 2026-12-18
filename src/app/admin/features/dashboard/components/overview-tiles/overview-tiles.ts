import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Access } from '../../../../access/access';
import { DashboardOverview } from '../../data/dashboard.models';
import { DashboardService } from '../../data/dashboard.service';
import { prefersReducedMotion } from '../../reduced-motion';

type LoadState = 'loading' | 'ready' | 'failed';

/** How long the numbers count up, in milliseconds. Matches $app-transition-slow. */
const countUpDuration = 600;

interface TileLine {
  /** A translation key taking `count`. */
  text: string;
  count: string;
  /** Absent when there's nothing to filter to. */
  route?: string;
  queryParams?: Params;
}

interface Tile {
  key: string;
  /** Full Tabler and soft-color classes, written as literals so the checkers see them. */
  icon: string;
  tone: string;
  value: number;
  label: string;
  route: string;
  queryParams?: Params;
  line: TileLine;
  /** The module page the tile summarizes, as a permission target. */
  target: string;
}

/**
 * The four overview tiles: students, teachers, groups, and themes awaiting review. Each label opens
 * the module's page, and each secondary line opens it already filtered (13-dashboard.md).
 */
@Component({
  selector: 'app-dashboard-overview-tiles',
  imports: [EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './overview-tiles.html',
  host: { class: 'd-block' }
})
export class OverviewTiles {
  private readonly access = inject(Access);
  private readonly service = inject(DashboardService);
  private readonly preferences = inject(Preferences);

  protected readonly state = signal<LoadState>('loading');
  protected readonly refreshing = signal(false);
  private readonly overview = signal<DashboardOverview | null>(null);

  /** How far the first load's count-up has come, from 0 to 1. */
  private readonly progress = signal(1);
  private frame = 0;

  protected readonly tiles = computed((): Tile[] => {
    const overview = this.overview();
    if (!overview) {
      return [];
    }
    const language = this.preferences.language();
    const count = (value: number) => formatNumber(value, language);
    const { students, teachers, groups, themes } = overview;
    const tiles: Tile[] = [
      {
        key: 'students',
        target: 'students:view',
        icon: 'ti-users',
        tone: 'bg-label-primary',
        value: students.total,
        label: 'admin.nav.students',
        route: '/users/students',
        line:
          students.withoutGroup > 0
            ? {
                text: 'dashboard.overview.studentsWithoutGroup',
                count: count(students.withoutGroup),
                route: '/users/students',
                queryParams: { group: 'none' }
              }
            : { text: 'dashboard.overview.allStudentsGrouped', count: '' }
      },
      {
        key: 'teachers',
        target: 'teachers:view',
        icon: 'ti-user',
        tone: 'bg-label-info',
        value: teachers.total,
        label: 'admin.nav.teachers',
        route: '/users/teachers',
        line:
          teachers.withoutGroups > 0
            ? {
                text: 'dashboard.overview.teachersWithoutGroups',
                count: count(teachers.withoutGroups),
                route: '/users/teachers',
                queryParams: { groups: 'none' }
              }
            : { text: 'dashboard.overview.allTeachersHaveGroups', count: '' }
      },
      {
        key: 'groups',
        target: 'groups:view',
        icon: 'ti-users-group',
        tone: 'bg-label-success',
        value: groups.total,
        label: 'admin.nav.groups',
        route: '/groups',
        line: { text: 'dashboard.overview.levelsInUse', count: count(groups.levelsInUse) }
      },
      {
        key: 'review',
        target: 'themes:view',
        icon: 'ti-category',
        tone: 'bg-label-warning',
        value: themes.awaitingReview,
        label: 'dashboard.overview.awaitingReview',
        route: '/themes',
        queryParams: { status: 'pending' },
        line: { text: 'dashboard.overview.themesTotal', count: count(themes.total), route: '/themes' }
      }
    ];
    return tiles.filter(({ target }) => this.access.can(target));
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
    void this.load();
  }

  protected format(value: number): string {
    return formatNumber(value, this.preferences.language());
  }

  /** The number on screen: it counts up once, then stays at the value. */
  protected shown(value: number): string {
    return this.format(Math.round(value * this.progress()));
  }

  /** Loads or refreshes the tiles. Never rejects: a failure shows this widget's error state. */
  async load(): Promise<void> {
    const firstLoad = !this.overview();
    if (!firstLoad) {
      this.refreshing.set(true);
    } else {
      this.state.set('loading');
    }
    try {
      this.overview.set(await this.service.overview());
      this.state.set('ready');
      if (firstLoad) {
        this.countUp();
      }
    } catch {
      this.overview.set(null);
      this.state.set('failed');
    } finally {
      this.refreshing.set(false);
    }
  }

  private countUp(): void {
    if (prefersReducedMotion()) {
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const elapsed = Math.min(1, Math.max(0, now - start) / countUpDuration);
      this.progress.set(1 - (1 - elapsed) ** 3);
      if (elapsed < 1) {
        this.frame = requestAnimationFrame(step);
      }
    };
    this.progress.set(0);
    this.frame = requestAnimationFrame(step);
  }
}
