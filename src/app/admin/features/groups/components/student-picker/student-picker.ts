import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Subject, debounceTime } from 'rxjs';

import { formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { initials } from '../../../../../shared/ui/avatar/avatar';
import { PersonRef, StudentSearchResult, byName } from '../../data/groups.models';
import { GroupsService } from '../../data/groups.service';

const searchDebounceMs = 300;
const resultLimit = 20;

/**
 * "Add students": search students and tick several, then add them to the form's list. Nothing is
 * saved here. The form passes the students it already has to `exclude()`, and passes `canClose()`
 * to NgbModal as `beforeDismiss`. Resolves with the chosen students.
 */
@Component({
  selector: 'app-student-picker',
  imports: [EmptyState, TranslocoPipe],
  templateUrl: './student-picker.html',
  styleUrl: './student-picker.scss'
})
export class StudentPicker {
  private readonly modal = inject(NgbActiveModal);
  private readonly groups = inject(GroupsService);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly preferences = inject(Preferences);

  protected readonly initials = initials;
  protected readonly search = signal('');
  protected readonly result = signal<StudentSearchResult | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  /** Kept across searches, by id. */
  protected readonly selected = signal<ReadonlyMap<string, PersonRef>>(new Map());

  protected readonly selectedCount = computed(() => {
    const count = this.selected().size;
    const language = this.preferences.language();
    const key = pluralKey(count, language, {
      one: 'groups.picker.selectedOne',
      few: 'groups.picker.selectedFew',
      many: 'groups.picker.selectedMany',
      other: 'groups.picker.selectedOther'
    });
    return { key, count: formatNumber(count, language) };
  });

  // Announced to screen readers after each search.
  protected readonly resultCount = computed(() => {
    const total = this.result()?.total ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(total, language, {
      one: 'groups.picker.resultCountOne',
      few: 'groups.picker.resultCountFew',
      many: 'groups.picker.resultCountMany',
      other: 'groups.picker.resultCountOther'
    });
    return { key, count: formatNumber(total, language) };
  });

  protected readonly limited = computed(() => {
    const result = this.result();
    if (!result || result.total <= result.items.length) {
      return null;
    }
    const language = this.preferences.language();
    return { shown: formatNumber(result.items.length, language), total: formatNumber(result.total, language) };
  });

  private excludeIds: readonly string[] = [];
  private requestId = 0;
  private readonly typed = new Subject<string>();

  constructor() {
    this.typed
      .pipe(debounceTime(searchDebounceMs), takeUntilDestroyed())
      .subscribe(() => void this.load());
  }

  /** Students already in the form, left out of the results. Call once, right after opening. */
  exclude(students: readonly PersonRef[]): void {
    this.excludeIds = students.map((student) => student.id);
    void this.load();
  }

  async canClose(): Promise<boolean> {
    return this.selected().size === 0 || this.dialogs.confirmDiscard();
  }

  protected onSearchInput(text: string): void {
    this.search.set(text);
    this.typed.next(text);
  }

  protected isSelected(student: PersonRef): boolean {
    return this.selected().has(student.id);
  }

  protected toggle(student: PersonRef, checked: boolean): void {
    const next = new Map(this.selected());
    if (checked) {
      next.set(student.id, student);
    } else {
      next.delete(student.id);
    }
    this.selected.set(next);
  }

  protected cancel(): void {
    this.modal.dismiss();
  }

  protected add(): void {
    this.modal.close([...this.selected().values()].sort(byName));
  }

  protected async load(): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const result = await this.groups.searchStudents({
        search: this.search(),
        excludeIds: this.excludeIds,
        limit: resultLimit
      });
      if (id === this.requestId) {
        this.result.set(result);
        this.failed.set(false);
      }
    } catch {
      if (id === this.requestId) {
        this.failed.set(true);
      }
    } finally {
      if (id === this.requestId) {
        this.loading.set(false);
      }
    }
  }
}
