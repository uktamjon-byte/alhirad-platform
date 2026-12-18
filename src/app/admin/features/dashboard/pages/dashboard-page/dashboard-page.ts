import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { Access } from '../../../../access/access';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { AiGeneration } from '../../components/ai-generation/ai-generation';
import { AwaitingReview } from '../../components/awaiting-review/awaiting-review';
import { GroupsByLevel } from '../../components/groups-by-level/groups-by-level';
import { Highlights } from '../../components/highlights/highlights';
import { OverviewTiles } from '../../components/overview-tiles/overview-tiles';
import { QuickActions, quickActions } from '../../components/quick-actions/quick-actions';
import { StudentFeedback } from '../../components/student-feedback/student-feedback';
import { ThemeStatus } from '../../components/theme-status/theme-status';

/**
 * The Dashboard at `/dashboard` (13-dashboard.md). Each widget loads, fails, and retries on its
 * own; the page only arranges them and runs Refresh (D5). No auto-refresh.
 */
@Component({
  selector: 'app-dashboard-page',
  imports: [
    AdminPageHeader,
    AiGeneration,
    AwaitingReview,
    GroupsByLevel,
    Highlights,
    OverviewTiles,
    QuickActions,
    StudentFeedback,
    ThemeStatus,
    TranslocoPipe
  ],
  templateUrl: './dashboard-page.html',
  host: { class: 'd-block' }
})
export class DashboardPage {
  private readonly access = inject(Access);

  /** Which widgets the user may see: each follows the module it summarizes. */
  protected readonly show = {
    highlights: computed(() =>
      ['themes:view', 'students:view', 'teachers:view', 'teacherRatings:view'].some((target) => this.access.can(target))
    ),
    overview: computed(() =>
      ['students:view', 'teachers:view', 'groups:view', 'themes:view'].some((target) => this.access.can(target))
    ),
    quickActions: computed(() => quickActions.some(({ target }) => this.access.can(target))),
    levels: computed(() => this.access.can('groups:view')),
    themeStatus: computed(() => this.access.can('themes:view')),
    ai: computed(() => this.access.can('aiDashboard:view')),
    review: computed(() => this.access.can('themes:view')),
    feedback: computed(() => this.access.can('teacherRatings:view'))
  };
  private readonly highlights = viewChild(Highlights);
  private readonly overview = viewChild(OverviewTiles);
  private readonly review = viewChild(AwaitingReview);
  private readonly levels = viewChild(GroupsByLevel);
  private readonly themeStatus = viewChild(ThemeStatus);
  private readonly ai = viewChild(AiGeneration);
  private readonly feedback = viewChild(StudentFeedback);

  protected readonly refreshing = signal(false);
  /** Set after a Refresh, for the live region. Cleared first so a repeat is announced again. */
  protected readonly announced = signal(false);

  protected async refresh(): Promise<void> {
    this.announced.set(false);
    this.refreshing.set(true);
    await Promise.all([
      this.highlights()?.load(),
      this.overview()?.load(),
      this.review()?.load(),
      this.levels()?.load(),
      this.themeStatus()?.load(),
      this.ai()?.load(),
      this.feedback()?.load()
    ]);
    this.refreshing.set(false);
    this.announced.set(true);
  }
}
