import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SortEvent } from 'primeng/api';
import { TableModule } from 'primeng/table';

import { formatDate, formatDateTime, formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { initials } from '../../../../../shared/ui/avatar/avatar';
import { Access } from '../../../../access/access';
import { GroupListItem, GroupSort } from '../../data/groups.models';
import { GroupActions } from '../group-actions/group-actions';

type SortField = 'name' | 'level' | 'studentCount' | 'updatedAt';

// PrimeNG sorts by column and direction; the page sorts by one named option.
const sortFields: Readonly<Record<GroupSort, { field: SortField; order: 1 | -1 }>> = {
  nameAsc: { field: 'name', order: 1 },
  nameDesc: { field: 'name', order: -1 },
  levelAsc: { field: 'level', order: 1 },
  levelDesc: { field: 'level', order: -1 },
  studentsAsc: { field: 'studentCount', order: 1 },
  studentsDesc: { field: 'studentCount', order: -1 },
  updatedAsc: { field: 'updatedAt', order: 1 },
  updatedDesc: { field: 'updatedAt', order: -1 }
};

// The groups list, on PrimeNG's table in lazy mode: the table shows the page it's given and reports
// sort clicks; the page owns the sort, fetches, and keeps it in the URL.
@Component({
  selector: 'app-groups-table',
  imports: [GroupActions, RouterLink, TableModule, TranslocoPipe],
  templateUrl: './groups-table.html',
  styleUrl: './groups-table.scss'
})
export class GroupsTable {
  private readonly access = inject(Access);
  /** The actions column is left out when the user may do none of its actions. */
  protected readonly showActions = computed(() =>
    ['groups:edit', 'groups:delete'].some((target) => this.access.can(target))
  );

  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly GroupListItem[]>();
  readonly sort = input.required<GroupSort>();
  readonly sortChange = output<GroupSort>();
  readonly delete = output<GroupListItem>();

  protected readonly initials = initials;
  protected readonly sortField = computed(() => sortFields[this.sort()].field);
  protected readonly sortOrder = computed(() => sortFields[this.sort()].order);
  // p-table takes a mutable array.
  protected readonly rows = computed(() => [...this.items()]);

  protected readonly trackById = (_index: number, group: GroupListItem): string => group.id;

  protected onSort(event: SortEvent): void {
    const entry = Object.entries(sortFields).find(
      ([, sort]) => sort.field === event.field && sort.order === event.order
    );
    if (entry && entry[0] !== this.sort()) {
      this.sortChange.emit(entry[0] as GroupSort);
    }
  }

  protected count(group: GroupListItem): string {
    return formatNumber(group.studentCount, this.preferences.language());
  }

  /** "14 students", under the name on narrow screens where the Students column is hidden. */
  protected studentCount(group: GroupListItem): { key: string; count: string } {
    const language = this.preferences.language();
    const key = pluralKey(group.studentCount, language, {
      one: 'groups.view.studentCountOne',
      few: 'groups.view.studentCountFew',
      many: 'groups.view.studentCountMany',
      other: 'groups.view.studentCountOther'
    });
    return { key, count: formatNumber(group.studentCount, language) };
  }

  protected date(group: GroupListItem): string {
    return formatDate(group.updatedAt, this.preferences.language());
  }

  protected dateTime(group: GroupListItem): string {
    return formatDateTime(group.updatedAt, this.preferences.language());
  }
}
