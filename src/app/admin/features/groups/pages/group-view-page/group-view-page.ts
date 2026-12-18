import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { map } from 'rxjs';

import { formatDate, formatDateTime, formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { avatarTone, initials } from '../../../../../shared/ui/avatar/avatar';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { Access } from '../../../../access/access';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { confirmGroupDelete } from '../../data/confirm-group-delete';
import { Group, GroupNotFoundError } from '../../data/groups.models';
import { GroupsService } from '../../data/groups.service';

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/**
 * A group at `groups/:id`, read-only: its details and members. Membership is changed only in the
 * edit form (09-groups.md), so Add students here goes there.
 */
@Component({
  selector: 'app-group-view-page',
  imports: [AdminPageHeader, EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './group-view-page.html',
  styleUrl: './group-view-page.scss',
  host: { class: 'd-block' }
})
export class GroupViewPage {
  protected readonly access = inject(Access);
  private readonly groups = inject(GroupsService);
  private readonly preferences = inject(Preferences);
  private readonly router = inject(Router);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);

  /**
   * Follows the URL. The router reuses this component when only the id changes, so a snapshot
   * would keep showing the previous group.
   */
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id')!)),
    { requireSync: true }
  );
  private requestId = 0;
  protected readonly initials = initials;
  protected readonly avatarTone = avatarTone;
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly group = signal<Group | null>(null);

  /** Members by name. */
  protected readonly students = computed(() =>
    [...(this.group()?.students ?? [])].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    )
  );

  // "12 students", with the plural form of the interface language.
  protected readonly studentCount = computed(() => {
    const count = this.students().length;
    const language = this.preferences.language();
    const key = pluralKey(count, language, {
      one: 'groups.view.studentCountOne',
      few: 'groups.view.studentCountFew',
      many: 'groups.view.studentCountMany',
      other: 'groups.view.studentCountOther'
    });
    return { key, count: formatNumber(count, language) };
  });

  /** The member count as a number in the interface language, for the stat tile and badge. */
  protected readonly studentTotal = computed(() =>
    formatNumber(this.students().length, this.preferences.language())
  );

  protected readonly date = computed(() => {
    const group = this.group();
    return group ? formatDate(group.updatedAt, this.preferences.language()) : '';
  });
  protected readonly dateTime = computed(() => {
    const group = this.group();
    return group ? formatDateTime(group.updatedAt, this.preferences.language()) : '';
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
    this.group.set(null);
    try {
      const group = await this.groups.get(id);
      // A reply for an id the page has since left is dropped.
      if (request === this.requestId) {
        this.group.set(group);
        this.loadState.set('ready');
      }
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof GroupNotFoundError ? 'notFound' : 'failed');
      }
    }
  }

  protected async delete(group: Group): Promise<void> {
    const target = { id: group.id, name: group.name, studentCount: group.students.length };
    if (await confirmGroupDelete(this.dialogs, this.groups, target, this.preferences.language())) {
      await this.router.navigate(['/groups']);
      this.toasts.success('groups.delete.success', { name: group.name });
    }
  }
}
