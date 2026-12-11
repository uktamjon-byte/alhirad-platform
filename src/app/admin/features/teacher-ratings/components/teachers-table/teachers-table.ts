import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SortEvent } from 'primeng/api';
import { TableModule } from 'primeng/table';

import { formatDate, formatDecimal, formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { initials } from '../../../../../shared/ui/avatar/avatar';
import {
  TeacherRatingSummary,
  TeacherSort,
  maxScore
} from '../../data/teacher-ratings.models';

type SortField = 'teacherName' | 'averageScore' | 'ratingCount' | 'lastRatedAt';

// PrimeNG sorts by column and direction; the page sorts by one named option.
const sortFields: Readonly<Record<TeacherSort, { field: SortField; order: 1 | -1 }>> = {
  nameAsc: { field: 'teacherName', order: 1 },
  nameDesc: { field: 'teacherName', order: -1 },
  averageAsc: { field: 'averageScore', order: 1 },
  averageDesc: { field: 'averageScore', order: -1 },
  countAsc: { field: 'ratingCount', order: 1 },
  countDesc: { field: 'ratingCount', order: -1 },
  lastAsc: { field: 'lastRatedAt', order: 1 },
  lastDesc: { field: 'lastRatedAt', order: -1 }
};

// The teacher list, on PrimeNG's table in lazy mode: the table shows the page it's given and reports
// sort clicks; the page owns the sort, fetches, and keeps it in the URL. Read-only: the teacher's
// name links to their ratings, and there are no row actions.
@Component({
  selector: 'app-teachers-table',
  imports: [RouterLink, TableModule, TranslocoPipe],
  templateUrl: './teachers-table.html',
  styleUrl: './teachers-table.scss'
})
export class TeachersTable {
  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly TeacherRatingSummary[]>();
  readonly sort = input.required<TeacherSort>();
  readonly sortChange = output<TeacherSort>();

  protected readonly initials = initials;
  protected readonly sortField = computed(() => sortFields[this.sort()].field);
  protected readonly sortOrder = computed(() => sortFields[this.sort()].order);
  // p-table takes a mutable array.
  protected readonly rows = computed(() => [...this.items()]);

  protected readonly trackById = (_index: number, summary: TeacherRatingSummary): string =>
    summary.teacherId;

  protected onSort(event: SortEvent): void {
    const entry = Object.entries(sortFields).find(
      ([, sort]) => sort.field === event.field && sort.order === event.order
    );
    if (entry && entry[0] !== this.sort()) {
      this.sortChange.emit(entry[0] as TeacherSort);
    }
  }

  protected average(average: number): { score: string; max: string } {
    const language = this.preferences.language();
    return { score: formatDecimal(average, language), max: formatNumber(maxScore, language) };
  }

  protected count(summary: TeacherRatingSummary): string {
    return formatNumber(summary.ratingCount, this.preferences.language());
  }

  protected ratingCount(summary: TeacherRatingSummary): { key: string; count: string } {
    const language = this.preferences.language();
    const key = pluralKey(summary.ratingCount, language, {
      one: 'teacherRatings.feedback.resultCountOne',
      few: 'teacherRatings.feedback.resultCountFew',
      many: 'teacherRatings.feedback.resultCountMany',
      other: 'teacherRatings.feedback.resultCountOther'
    });
    return { key, count: formatNumber(summary.ratingCount, language) };
  }

  // Date only: rating times are never shown (08-teacher-ratings.md).
  protected date(date: Date): string {
    return formatDate(date, this.preferences.language());
  }
}
