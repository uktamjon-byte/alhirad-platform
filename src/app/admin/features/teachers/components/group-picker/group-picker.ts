import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Subject, debounceTime } from 'rxjs';

import { formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { AssignableGroup, GroupSearchResult, byGroupName } from '../../data/teachers.models';
import { TeachersService } from '../../data/teachers.service';

const searchDebounceMs = 300;
const resultLimit = 20;

/**
 * "Assign groups": search groups and tick several, then add them to the form's list. Nothing is
 * saved here. Each group shows its current teacher, because assigning it moves it (D4). The form
 * passes the groups it already has to `exclude()`, and `canClose()` to NgbModal as `beforeDismiss`.
 * Resolves with the chosen groups. A sibling of Students' group picker, not an extraction: that
 * one adds memberships, this one moves a group's only teacher (B1).
 */
@Component({
  selector: 'app-teacher-group-picker',
  imports: [EmptyState, TranslocoPipe],
  templateUrl: './group-picker.html',
  styleUrl: './group-picker.scss'
})
export class GroupPicker {
  private readonly modal = inject(NgbActiveModal);
  private readonly teachers = inject(TeachersService);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly preferences = inject(Preferences);

  protected readonly search = signal('');
  protected readonly result = signal<GroupSearchResult | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  /** Kept across searches, by id. */
  protected readonly selected = signal<ReadonlyMap<string, AssignableGroup>>(new Map());

  protected readonly selectedCount = computed(() => {
    const count = this.selected().size;
    const language = this.preferences.language();
    const key = pluralKey(count, language, {
      one: 'teachers.picker.selectedOne',
      few: 'teachers.picker.selectedFew',
      many: 'teachers.picker.selectedMany',
      other: 'teachers.picker.selectedOther'
    });
    return { key, count: formatNumber(count, language) };
  });

  // Announced to screen readers after each search.
  protected readonly resultCount = computed(() => {
    const total = this.result()?.total ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(total, language, {
      one: 'teachers.picker.resultCountOne',
      few: 'teachers.picker.resultCountFew',
      many: 'teachers.picker.resultCountMany',
      other: 'teachers.picker.resultCountOther'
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

  /** Groups already in the form, left out of the results. Call once, right after opening. */
  exclude(groups: readonly AssignableGroup[]): void {
    this.excludeIds = groups.map((group) => group.id);
    void this.load();
  }

  async canClose(): Promise<boolean> {
    return this.selected().size === 0 || this.dialogs.confirmDiscard();
  }

  protected onSearchInput(text: string): void {
    this.search.set(text);
    this.typed.next(text);
  }

  protected isSelected(group: AssignableGroup): boolean {
    return this.selected().has(group.id);
  }

  protected toggle(group: AssignableGroup, checked: boolean): void {
    const next = new Map(this.selected());
    if (checked) {
      next.set(group.id, group);
    } else {
      next.delete(group.id);
    }
    this.selected.set(next);
  }

  protected cancel(): void {
    this.modal.dismiss();
  }

  protected assign(): void {
    this.modal.close([...this.selected().values()].sort(byGroupName));
  }

  protected async load(): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const result = await this.teachers.searchGroups({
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
