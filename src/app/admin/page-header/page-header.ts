import { Component, inject, input } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { Crumb } from '../navigation';

@Component({
  selector: 'app-page-header',
  imports: [RouterLink, TranslocoPipe],
  templateUrl: './page-header.html',
  styleUrl: './page-header.scss',
  host: {
    class:
      'd-flex flex-column flex-sm-row flex-sm-wrap align-items-sm-center justify-content-sm-between gap-3 mb-4'
  }
})
export class PageHeader {
  readonly title = input.required<string>();

  // The page's own route, so pages don't pass it in. A new page means a new header.
  protected readonly breadcrumb: readonly Crumb[] =
    inject(ActivatedRoute).snapshot.data['breadcrumb'] ?? [];
}
