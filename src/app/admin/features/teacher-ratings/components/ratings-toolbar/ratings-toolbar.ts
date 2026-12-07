import { Component, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';

import { formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import {
  CommentFilter,
  RatingSort,
  RatingsQuery,
  Score,
  maxScore,
  ratingSortLabels,
  ratingSorts,
  scores
} from '../../data/teacher-ratings.models';

interface Option<T> {
  value: T;
  label: string;
}

// The feedback filters (score, with comments) and sort. The page owns the state (in the URL); this
// only reports changes.
@Component({
  selector: 'app-ratings-toolbar',
  imports: [FormsModule, Select, SelectButton, TranslocoPipe],
  templateUrl: './ratings-toolbar.html',
  styleUrl: './ratings-toolbar.scss',
  host: { class: 'd-flex flex-wrap align-items-center gap-3' }
})
export class RatingsToolbar {
  private readonly transloco = inject(TranslocoService);
  private readonly preferences = inject(Preferences);

  readonly state = input.required<RatingsQuery>();
  readonly scoreChange = output<Score | null>();
  readonly commentsChange = output<CommentFilter>();
  readonly sortChange = output<RatingSort>();

  // Option labels are translated here, so PrimeNG's type-ahead and screen readers get real words.
  // This re-runs once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  protected readonly scoreOptions = computed((): Option<Score>[] => {
    this.translations();
    const language = this.preferences.language();
    const max = formatNumber(maxScore, language);
    return scores.map((score) => ({
      value: score,
      label: this.transloco.translate('teacherRatings.outOf', {
        score: formatNumber(score, language),
        max
      })
    }));
  });

  protected readonly commentOptions = computed((): Option<CommentFilter>[] => {
    this.translations();
    return [
      { value: 'all', label: this.transloco.translate('teacherRatings.feedback.allFeedback') },
      { value: 'withComments', label: this.transloco.translate('teacherRatings.feedback.withComments') }
    ];
  });

  protected readonly sortOptions = computed((): Option<RatingSort>[] => {
    this.translations();
    return ratingSorts.map((sort) => ({
      value: sort,
      label: this.transloco.translate(ratingSortLabels[sort])
    }));
  });
}
