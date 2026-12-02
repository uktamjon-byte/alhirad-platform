import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { PageHeader } from '../page-header/page-header';
import { PageAction, mockPageActions } from '../shell.mock';

// Reused by every route until its feature replaces it.
@Component({
  selector: 'app-placeholder-page',
  imports: [PageHeader, TranslocoPipe],
  templateUrl: './placeholder-page.html'
})
export class PlaceholderPage {
  private readonly route = inject(ActivatedRoute).snapshot;

  // The route's title key, which also sets the browser tab title.
  protected readonly title = this.route.title ?? '';
  protected readonly actions: readonly PageAction[] =
    mockPageActions[this.route.routeConfig?.path ?? ''] ?? [];

  // Stub until the owning feature exists.
  protected runAction(): void {}
}
