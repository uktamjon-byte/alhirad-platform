import { Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { TableModule } from 'primeng/table';

import { formatDate, formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { initials } from '../../../../../shared/ui/avatar/avatar';
import {
  Score,
  TeacherRating,
  maxScore,
  scoreTone
} from '../../data/teacher-ratings.models';

// One teacher's ratings, each with the student who gave it (shown to admin staff only). Sorting is
// in the toolbar's select, so the headers don't sort. Read-only.
@Component({
  selector: 'app-ratings-table',
  imports: [TableModule, TranslocoPipe],
  templateUrl: './ratings-table.html',
  styleUrl: './ratings-table.scss'
})
export class RatingsTable {
  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly TeacherRating[]>();

  protected readonly initials = initials;
  protected readonly scoreTone = scoreTone;
  // p-table takes a mutable array.
  protected readonly rows = computed(() => [...this.items()]);

  protected readonly trackById = (_index: number, rating: TeacherRating): string => rating.id;

  protected score(score: Score): { score: string; max: string } {
    const language = this.preferences.language();
    return { score: formatNumber(score, language), max: formatNumber(maxScore, language) };
  }

  // Date only: rating times are never shown (08-teacher-ratings.md).
  protected date(date: Date): string {
    return formatDate(date, this.preferences.language());
  }
}
