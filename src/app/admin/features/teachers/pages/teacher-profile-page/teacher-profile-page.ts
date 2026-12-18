import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { map } from 'rxjs';

import {
  formatDate,
  formatDateTime,
  formatDecimal,
  formatNumber,
  pluralKey
} from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { avatarTone, initials } from '../../../../../shared/ui/avatar/avatar';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { Access } from '../../../../access/access';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { confirmTeacherDelete } from '../../data/confirm-teacher-delete';
import { Teacher, TeacherGroup, TeacherNotFoundError, maxScore } from '../../data/teachers.models';
import { TeachersService } from '../../data/teachers.service';

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/**
 * A teacher's profile at `users/teachers/:id`, read-only: details, groups, the levels and students
 * that come from those groups (D3), and the rating summary with a link to Teacher Ratings (D5).
 * Groups are assigned in the edit form (D4), so Assign groups here goes there.
 */
@Component({
  selector: 'app-teacher-profile-page',
  imports: [AdminPageHeader, EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './teacher-profile-page.html',
  styleUrl: './teacher-profile-page.scss',
  host: { class: 'd-block' }
})
export class TeacherProfilePage {
  protected readonly access = inject(Access);
  private readonly teachers = inject(TeachersService);
  private readonly preferences = inject(Preferences);
  private readonly router = inject(Router);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);

  /**
   * Follows the URL. The router reuses this component when only the id changes, so a snapshot
   * would keep showing the previous teacher.
   */
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id')!)),
    { requireSync: true }
  );
  private requestId = 0;
  protected readonly initials = initials;
  protected readonly avatarTone = avatarTone;
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly teacher = signal<Teacher | null>(null);

  // "3 groups", with the plural form of the interface language.
  protected readonly groupCount = computed(() => {
    const count = this.teacher()?.groups.length ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(count, language, {
      one: 'teachers.view.groupCountOne',
      few: 'teachers.view.groupCountFew',
      many: 'teachers.view.groupCountMany',
      other: 'teachers.view.groupCountOther'
    });
    return { key, count: formatNumber(count, language) };
  });

  /** Counts as numbers in the interface language, for the stat tiles and the badge. */
  protected readonly groupTotal = computed(() =>
    formatNumber(this.teacher()?.groups.length ?? 0, this.preferences.language())
  );
  protected readonly studentTotal = computed(() =>
    formatNumber(this.teacher()?.studentCount ?? 0, this.preferences.language())
  );

  /** "4.6 / 5" and "Based on 23 ratings", or null with no ratings. */
  protected readonly rating = computed(() => {
    const rating = this.teacher()?.rating;
    if (!rating || rating.averageScore === null) {
      return null;
    }
    const language = this.preferences.language();
    const basedOn = pluralKey(rating.ratingCount, language, {
      one: 'teachers.view.basedOnOne',
      few: 'teachers.view.basedOnFew',
      many: 'teachers.view.basedOnMany',
      other: 'teachers.view.basedOnOther'
    });
    return {
      score: formatDecimal(rating.averageScore, language),
      max: formatNumber(maxScore, language),
      basedOn,
      count: formatNumber(rating.ratingCount, language)
    };
  });

  protected readonly dates = computed(() => {
    const teacher = this.teacher();
    const language = this.preferences.language();
    return teacher
      ? {
          added: formatDate(teacher.createdAt, language),
          addedFull: formatDateTime(teacher.createdAt, language),
          updated: formatDate(teacher.updatedAt, language),
          updatedFull: formatDateTime(teacher.updatedAt, language)
        }
      : null;
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.load(id));
    });
  }

  /** "14 students" on a group tile. */
  protected studentCount(group: TeacherGroup): { key: string; count: string } {
    const language = this.preferences.language();
    const key = pluralKey(group.studentCount, language, {
      one: 'teachers.view.studentCountOne',
      few: 'teachers.view.studentCountFew',
      many: 'teachers.view.studentCountMany',
      other: 'teachers.view.studentCountOther'
    });
    return { key, count: formatNumber(group.studentCount, language) };
  }

  protected async load(id = this.id()): Promise<void> {
    const request = ++this.requestId;
    this.loadState.set('loading');
    this.teacher.set(null);
    try {
      const teacher = await this.teachers.get(id);
      // A reply for an id the page has since left is dropped.
      if (request === this.requestId) {
        this.teacher.set(teacher);
        this.loadState.set('ready');
      }
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof TeacherNotFoundError ? 'notFound' : 'failed');
      }
    }
  }

  protected async delete(teacher: Teacher): Promise<void> {
    const target = { id: teacher.id, name: teacher.name, groupCount: teacher.groups.length };
    if (await confirmTeacherDelete(this.dialogs, this.teachers, target, this.preferences.language())) {
      await this.router.navigate(['/users/teachers']);
      this.toasts.success('teachers.delete.success', { name: teacher.name });
    }
  }
}
