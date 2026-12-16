import { Component, signal, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { AiGeneration } from '../../components/ai-generation/ai-generation';
import { AwaitingReview } from '../../components/awaiting-review/awaiting-review';
import { GroupsByLevel } from '../../components/groups-by-level/groups-by-level';
import { Highlights } from '../../components/highlights/highlights';
import { OverviewTiles } from '../../components/overview-tiles/overview-tiles';
import { QuickActions } from '../../components/quick-actions/quick-actions';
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
  private readonly highlights = viewChild.required(Highlights);
  private readonly overview = viewChild.required(OverviewTiles);
  private readonly review = viewChild.required(AwaitingReview);
  private readonly levels = viewChild.required(GroupsByLevel);
  private readonly themeStatus = viewChild.required(ThemeStatus);
  private readonly ai = viewChild.required(AiGeneration);
  private readonly feedback = viewChild.required(StudentFeedback);

  protected readonly refreshing = signal(false);
  /** Set after a Refresh, for the live region. Cleared first so a repeat is announced again. */
  protected readonly announced = signal(false);

  protected async refresh(): Promise<void> {
    this.announced.set(false);
    this.refreshing.set(true);
    await Promise.all([
      this.highlights().load(),
      this.overview().load(),
      this.review().load(),
      this.levels().load(),
      this.themeStatus().load(),
      this.ai().load(),
      this.feedback().load()
    ]);
    this.refreshing.set(false);
    this.announced.set(true);
  }
}
