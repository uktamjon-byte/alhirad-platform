import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SortEvent } from 'primeng/api';
import { TableModule } from 'primeng/table';

import { formatDate, formatDateTime, formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { avatarTone, initials } from '../../../../../shared/ui/avatar/avatar';
import { Access } from '../../../../access/access';
import { Student, StudentSort } from '../../data/students.models';
import { StudentActions } from '../student-actions/student-actions';

type SortField = 'name' | 'groupCount' | 'createdAt';

// PrimeNG sorts by column and direction; the page sorts by one named option.
const sortFields: Readonly<Record<StudentSort, { field: SortField; order: 1 | -1 }>> = {
  nameAsc: { field: 'name', order: 1 },
  nameDesc: { field: 'name', order: -1 },
  groupsAsc: { field: 'groupCount', order: 1 },
  groupsDesc: { field: 'groupCount', order: -1 },
  addedAsc: { field: 'createdAt', order: 1 },
  addedDesc: { field: 'createdAt', order: -1 }
};

/** Teacher names shown before "+N"; the rest are in the cell's tooltip. */
const shownTeachers = 2;

// The students list, on PrimeNG's table in lazy mode: the table shows the page it's given and
// reports sort clicks; the page owns the sort, fetches, and keeps it in the URL.
@Component({
  selector: 'app-students-table',
  imports: [RouterLink, StudentActions, TableModule, TranslocoPipe],
  templateUrl: './students-table.html',
  styleUrl: './students-table.scss'
})
export class StudentsTable {
  private readonly access = inject(Access);
  /** The actions column is left out when the user may do none of its actions. */
  protected readonly showActions = computed(() =>
    ['students:edit', 'students:delete'].some((target) => this.access.can(target))
  );

  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly Student[]>();
  readonly sort = input.required<StudentSort>();
  readonly sortChange = output<StudentSort>();
  readonly delete = output<Student>();

  protected readonly initials = initials;
  protected readonly avatarTone = avatarTone;
  protected readonly shownTeachers = shownTeachers;
  protected readonly sortField = computed(() => sortFields[this.sort()].field);
  protected readonly sortOrder = computed(() => sortFields[this.sort()].order);
  // p-table takes a mutable array.
  protected readonly rows = computed(() => [...this.items()]);

  protected readonly trackById = (_index: number, student: Student): string => student.id;

  protected onSort(event: SortEvent): void {
    const entry = Object.entries(sortFields).find(
      ([, sort]) => sort.field === event.field && sort.order === event.order
    );
    if (entry && entry[0] !== this.sort()) {
      this.sortChange.emit(entry[0] as StudentSort);
    }
  }

  protected count(student: Student): string {
    return formatNumber(student.groups.length, this.preferences.language());
  }

  /** "2 groups", under the name on narrow screens where the Groups column is hidden. */
  protected groupCount(student: Student): { key: string; count: string } {
    const language = this.preferences.language();
    const key = pluralKey(student.groups.length, language, {
      one: 'students.view.groupCountOne',
      few: 'students.view.groupCountFew',
      many: 'students.view.groupCountMany',
      other: 'students.view.groupCountOther'
    });
    return { key, count: formatNumber(student.groups.length, language) };
  }

  /** "+3" after the first teachers, with the number in the interface language. */
  protected moreTeachers(student: Student): string {
    return formatNumber(student.teachers.length - shownTeachers, this.preferences.language());
  }

  protected teacherNames(student: Student): string {
    return student.teachers.map((teacher) => teacher.name).join(', ');
  }

  protected date(student: Student): string {
    return formatDate(student.createdAt, this.preferences.language());
  }

  protected dateTime(student: Student): string {
    return formatDateTime(student.createdAt, this.preferences.language());
  }
}
