import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SortEvent } from 'primeng/api';
import { TableModule } from 'primeng/table';

import {
  formatDate,
  formatDateTime,
  formatDecimal,
  formatNumber,
  pluralKey
} from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { avatarTone, initials } from '../../../../../shared/ui/avatar/avatar';
import { Access } from '../../../../access/access';
import { Teacher, TeacherSort, maxScore } from '../../data/teachers.models';
import { TeacherActions } from '../teacher-actions/teacher-actions';

type SortField = 'name' | 'groupCount' | 'studentCount' | 'averageScore' | 'createdAt';

// PrimeNG sorts by column and direction; the page sorts by one named option.
const sortFields: Readonly<Record<TeacherSort, { field: SortField; order: 1 | -1 }>> = {
  nameAsc: { field: 'name', order: 1 },
  nameDesc: { field: 'name', order: -1 },
  groupsAsc: { field: 'groupCount', order: 1 },
  groupsDesc: { field: 'groupCount', order: -1 },
  studentsAsc: { field: 'studentCount', order: 1 },
  studentsDesc: { field: 'studentCount', order: -1 },
  ratingAsc: { field: 'averageScore', order: 1 },
  ratingDesc: { field: 'averageScore', order: -1 },
  addedAsc: { field: 'createdAt', order: 1 },
  addedDesc: { field: 'createdAt', order: -1 }
};

// The teachers list, on PrimeNG's table in lazy mode: the table shows the page it's given and
// reports sort clicks; the page owns the sort, fetches, and keeps it in the URL.
@Component({
  selector: 'app-teachers-table',
  imports: [RouterLink, TableModule, TeacherActions, TranslocoPipe],
  templateUrl: './teachers-table.html',
  styleUrl: './teachers-table.scss'
})
export class TeachersTable {
  private readonly access = inject(Access);
  /** The actions column is left out when the user may do none of its actions. */
  protected readonly showActions = computed(() =>
    ['teachers:edit', 'teachers:delete'].some((target) => this.access.can(target))
  );

  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly Teacher[]>();
  readonly sort = input.required<TeacherSort>();
  readonly sortChange = output<TeacherSort>();
  readonly delete = output<Teacher>();

  protected readonly initials = initials;
  protected readonly avatarTone = avatarTone;
  protected readonly sortField = computed(() => sortFields[this.sort()].field);
  protected readonly sortOrder = computed(() => sortFields[this.sort()].order);
  // p-table takes a mutable array.
  protected readonly rows = computed(() => [...this.items()]);

  protected readonly trackById = (_index: number, teacher: Teacher): string => teacher.id;

  protected onSort(event: SortEvent): void {
    const entry = Object.entries(sortFields).find(
      ([, sort]) => sort.field === event.field && sort.order === event.order
    );
    if (entry && entry[0] !== this.sort()) {
      this.sortChange.emit(entry[0] as TeacherSort);
    }
  }

  protected number(value: number): string {
    return formatNumber(value, this.preferences.language());
  }

  /** "4.6 / 5", as on Teacher Ratings. */
  protected average(average: number): { score: string; max: string } {
    const language = this.preferences.language();
    return { score: formatDecimal(average, language), max: formatNumber(maxScore, language) };
  }

  /** "3 groups", under the name on narrow screens where the Groups column is hidden. */
  protected groupCount(teacher: Teacher): { key: string; count: string } {
    const language = this.preferences.language();
    const key = pluralKey(teacher.groups.length, language, {
      one: 'teachers.view.groupCountOne',
      few: 'teachers.view.groupCountFew',
      many: 'teachers.view.groupCountMany',
      other: 'teachers.view.groupCountOther'
    });
    return { key, count: formatNumber(teacher.groups.length, language) };
  }

  protected date(teacher: Teacher): string {
    return formatDate(teacher.createdAt, this.preferences.language());
  }

  protected dateTime(teacher: Teacher): string {
    return formatDateTime(teacher.createdAt, this.preferences.language());
  }
}
