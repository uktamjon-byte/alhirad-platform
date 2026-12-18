import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SortEvent } from 'primeng/api';
import { TableModule } from 'primeng/table';

import { formatDate, formatDateTime } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { Access } from '../../../../access/access';
import { Theme, ThemeSort, categoryLabels } from '../../data/themes.models';
import { ThemeActions } from '../theme-actions/theme-actions';
import { ThemeStatusBadge } from '../theme-status-badge/theme-status-badge';

type SortField = 'title' | 'updatedAt';

// PrimeNG sorts by column and direction; the page sorts by one named option.
const sortFields: Readonly<Record<ThemeSort, { field: SortField; order: 1 | -1 }>> = {
  titleAsc: { field: 'title', order: 1 },
  titleDesc: { field: 'title', order: -1 },
  updatedAsc: { field: 'updatedAt', order: 1 },
  updatedDesc: { field: 'updatedAt', order: -1 }
};

// The themes list, on PrimeNG's table in lazy mode: the table shows the page it's given and reports
// sort clicks; the page owns the sort, fetches, and keeps it in the URL.
@Component({
  selector: 'app-themes-table',
  imports: [RouterLink, TableModule, ThemeActions, ThemeStatusBadge, TranslocoPipe],
  templateUrl: './themes-table.html',
  styleUrl: './themes-table.scss'
})
export class ThemesTable {
  private readonly access = inject(Access);
  /** The actions column is left out when the user may do none of its actions. */
  protected readonly showActions = computed(() =>
    ['themes:edit', 'themes:delete'].some((target) => this.access.can(target))
  );

  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly Theme[]>();
  readonly sort = input.required<ThemeSort>();
  readonly sortChange = output<ThemeSort>();
  readonly delete = output<Theme>();

  protected readonly sortField = computed(() => sortFields[this.sort()].field);
  protected readonly sortOrder = computed(() => sortFields[this.sort()].order);
  // p-table takes a mutable array.
  protected readonly rows = computed(() => [...this.items()]);

  protected readonly trackById = (_index: number, theme: Theme): string => theme.id;

  protected onSort(event: SortEvent): void {
    const entry = Object.entries(sortFields).find(
      ([, sort]) => sort.field === event.field && sort.order === event.order
    );
    if (entry && entry[0] !== this.sort()) {
      this.sortChange.emit(entry[0] as ThemeSort);
    }
  }

  protected categoryLabel(theme: Theme): string {
    return categoryLabels[theme.category];
  }

  protected date(theme: Theme): string {
    return formatDate(theme.updatedAt, this.preferences.language());
  }

  protected dateTime(theme: Theme): string {
    return formatDateTime(theme.updatedAt, this.preferences.language());
  }
}
