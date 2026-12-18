import { Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SortEvent } from 'primeng/api';
import { TableModule } from 'primeng/table';

import { formatDate, formatDateTime, formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { Access } from '../../../../access/access';
import { Level, LevelSort } from '../../data/levels.models';
import { LevelActionEvent, LevelActions } from '../level-actions/level-actions';

type SortField = 'order' | 'name' | 'updatedAt';

// PrimeNG sorts by column and direction; the page sorts by one named option.
const sortFields: Readonly<Record<LevelSort, { field: SortField; order: 1 | -1 }>> = {
  orderAsc: { field: 'order', order: 1 },
  orderDesc: { field: 'order', order: -1 },
  nameAsc: { field: 'name', order: 1 },
  nameDesc: { field: 'name', order: -1 },
  updatedAsc: { field: 'updatedAt', order: 1 },
  updatedDesc: { field: 'updatedAt', order: -1 }
};

// The levels list, on PrimeNG's table in lazy mode: the table shows the page it's given and reports
// sort clicks; the page owns the sort, fetches, and keeps it in the URL.
@Component({
  selector: 'app-levels-table',
  imports: [LevelActions, TableModule, TranslocoPipe],
  templateUrl: './levels-table.html',
  styleUrl: './levels-table.scss'
})
export class LevelsTable {
  private readonly access = inject(Access);
  /** The actions column is left out when the user may do none of its actions. */
  protected readonly showActions = computed(() =>
    ['levels:edit', 'levels:delete'].some((target) => this.access.can(target))
  );

  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly Level[]>();
  readonly sort = input.required<LevelSort>();
  readonly sortChange = output<LevelSort>();
  readonly action = output<LevelActionEvent>();

  protected readonly sortField = computed(() => sortFields[this.sort()].field);
  protected readonly sortOrder = computed(() => sortFields[this.sort()].order);
  // p-table takes a mutable array.
  protected readonly rows = computed(() => [...this.items()]);

  // By id, so an edited level keeps its row, and focus can return to its buttons.
  protected readonly trackById = (_index: number, level: Level): string => level.id;

  protected onSort(event: SortEvent): void {
    const entry = Object.entries(sortFields).find(
      ([, sort]) => sort.field === event.field && sort.order === event.order
    );
    if (entry && entry[0] !== this.sort()) {
      this.sortChange.emit(entry[0] as LevelSort);
    }
  }

  protected order(level: Level): string {
    return formatNumber(level.order, this.preferences.language());
  }

  protected date(level: Level): string {
    return formatDate(level.updatedAt, this.preferences.language());
  }

  protected dateTime(level: Level): string {
    return formatDateTime(level.updatedAt, this.preferences.language());
  }
}
