import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { map } from 'rxjs';

import { formatDate, formatDateTime, formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { avatarTone, initials } from '../../../../../shared/ui/avatar/avatar';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { Access } from '../../../../access/access';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { confirmStudentDelete } from '../../data/confirm-student-delete';
import { Student, StudentNotFoundError } from '../../data/students.models';
import { StudentsService } from '../../data/students.service';

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/**
 * A student's profile at `users/students/:id`, read-only: details, groups, and the levels and
 * teachers that come from those groups (D3). Groups are changed in the edit form (D4), so Add to
 * groups here goes there.
 */
@Component({
  selector: 'app-student-profile-page',
  imports: [AdminPageHeader, EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './student-profile-page.html',
  styleUrl: './student-profile-page.scss',
  host: { class: 'd-block' }
})
export class StudentProfilePage {
  protected readonly access = inject(Access);
  private readonly students = inject(StudentsService);
  private readonly preferences = inject(Preferences);
  private readonly router = inject(Router);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);

  /**
   * Follows the URL. The router reuses this component when only the id changes, so a snapshot
   * would keep showing the previous student.
   */
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id')!)),
    { requireSync: true }
  );
  private requestId = 0;
  protected readonly initials = initials;
  protected readonly avatarTone = avatarTone;
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly student = signal<Student | null>(null);

  // "3 groups", with the plural form of the interface language.
  protected readonly groupCount = computed(() => {
    const count = this.student()?.groups.length ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(count, language, {
      one: 'students.view.groupCountOne',
      few: 'students.view.groupCountFew',
      many: 'students.view.groupCountMany',
      other: 'students.view.groupCountOther'
    });
    return { key, count: formatNumber(count, language) };
  });

  /** Counts as numbers in the interface language, for the stat tiles and the badge. */
  protected readonly groupTotal = computed(() =>
    formatNumber(this.student()?.groups.length ?? 0, this.preferences.language())
  );
  protected readonly teacherTotal = computed(() =>
    formatNumber(this.student()?.teachers.length ?? 0, this.preferences.language())
  );

  protected readonly dates = computed(() => {
    const student = this.student();
    const language = this.preferences.language();
    return student
      ? {
          added: formatDate(student.createdAt, language),
          addedFull: formatDateTime(student.createdAt, language),
          updated: formatDate(student.updatedAt, language),
          updatedFull: formatDateTime(student.updatedAt, language)
        }
      : null;
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.load(id));
    });
  }

  protected async load(id = this.id()): Promise<void> {
    const request = ++this.requestId;
    this.loadState.set('loading');
    this.student.set(null);
    try {
      const student = await this.students.get(id);
      // A reply for an id the page has since left is dropped.
      if (request === this.requestId) {
        this.student.set(student);
        this.loadState.set('ready');
      }
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof StudentNotFoundError ? 'notFound' : 'failed');
      }
    }
  }

  protected async delete(student: Student): Promise<void> {
    const target = { id: student.id, name: student.name, groupCount: student.groups.length };
    if (await confirmStudentDelete(this.dialogs, this.students, target, this.preferences.language())) {
      await this.router.navigate(['/users/students']);
      this.toasts.success('students.delete.success', { name: student.name });
    }
  }
}
