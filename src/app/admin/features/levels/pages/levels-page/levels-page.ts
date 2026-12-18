import { Component, ElementRef, Injector, afterNextRender, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { map } from 'rxjs';

import { formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { Access } from '../../../../access/access';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { LevelActionEvent } from '../../components/level-actions/level-actions';
import { LevelDialog } from '../../components/level-dialog/level-dialog';
import { LevelsTable } from '../../components/levels-table/levels-table';
import { LevelsToolbar } from '../../components/levels-toolbar/levels-toolbar';
import { hasSearch, readState, writeState } from '../../data/levels-url';
import { Level, LevelPage, LevelsQuery, levelLabel, pageSizes } from '../../data/levels.models';
import { LevelsService } from '../../data/levels.service';

@Component({
  selector: 'app-levels-page',
  imports: [AdminPageHeader, EmptyState, LevelsTable, LevelsToolbar, PaginatorModule, TranslocoPipe],
  templateUrl: './levels-page.html',
  host: { class: 'd-block' }
})
export class LevelsPage {
  protected readonly access = inject(Access);
  private readonly levels = inject(LevelsService);
  private readonly preferences = inject(Preferences);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly modal = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);
  private readonly results = viewChild.required<ElementRef<HTMLElement>>('results');

  /** The URL is the source of truth for search, sort, and page. */
  protected readonly state = toSignal(this.route.queryParamMap.pipe(map(readState)), {
    requireSync: true
  });
  private readonly query = computed(() => this.state(), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b)
  });

  protected readonly pageSizes = [...pageSizes];
  protected readonly result = signal<LevelPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly searching = computed(() => hasSearch(this.state()));

  // "Showing 1–10 of 6", with numbers in the interface language.
  protected readonly range = computed(() => {
    const language = this.preferences.language();
    const { page, pageSize } = this.state();
    const total = this.result()?.total ?? 0;
    return {
      from: formatNumber(Math.min((page - 1) * pageSize + 1, total), language),
      to: formatNumber(Math.min(page * pageSize, total), language),
      total: formatNumber(total, language)
    };
  });

  // Announced to screen readers after each search.
  protected readonly resultCount = computed(() => {
    const total = this.result()?.total ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(total, language, {
      one: 'levels.resultCountOne',
      few: 'levels.resultCountFew',
      many: 'levels.resultCountMany',
      other: 'levels.resultCountOther'
    });
    return { key, count: formatNumber(total, language) };
  });

  // Increased after every change, so the list loads again.
  private readonly version = signal(0);
  private requestId = 0;

  constructor() {
    effect(() => {
      const query = this.query();
      this.version();
      untracked(() => void this.load(query));
    });
  }

  protected onAction({ level, action }: LevelActionEvent): void {
    if (action === 'edit') {
      this.openDialog(level);
    } else {
      void this.deleteOne(level);
    }
  }

  protected openDialog(level?: Level): void {
    if (this.modal.hasOpenModals()) {
      return;
    }
    const ref = this.modal.open(LevelDialog, {
      centered: true,
      backdrop: 'static',
      ariaLabelledBy: 'level-dialog-title',
      // NgbModal would otherwise use the root injector, without Transloco or LevelsService.
      injector: this.injector,
      beforeDismiss: () => (ref.componentInstance as LevelDialog).canClose()
    });
    if (level) {
      (ref.componentInstance as LevelDialog).edit(level);
    }
    ref.result.then(
      (saved: Level) => {
        this.reload();
        this.toasts.success(level ? 'levels.edit.success' : 'levels.create.success', {
          name: levelLabel(saved)
        });
      },
      () => undefined
    );
  }

  private async deleteOne(level: Level): Promise<void> {
    const name = levelLabel(level);
    const deleted = await this.dialogs.confirm({
      title: 'levels.delete.title',
      message: 'levels.delete.message',
      params: { name },
      confirmLabel: 'levels.actions.delete',
      tone: 'danger',
      action: () => this.levels.remove(level.id)
    });
    if (deleted) {
      this.reload();
      this.toasts.success('levels.delete.success', { name });
      // The row and its menu are gone, so focus would otherwise fall to the body.
      afterNextRender(() => this.results().nativeElement.focus({ preventScroll: true }), {
        injector: this.injector
      });
    }
  }

  protected retry(): void {
    void this.load(this.query());
  }

  // Search, sort, and page size replace the history entry, so typing doesn't fill it. Page changes
  // push one, so Back returns to them.
  protected update(changes: Partial<LevelsQuery>, replaceUrl = true): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: writeState({ ...this.state(), ...changes }),
      replaceUrl
    });
  }

  protected onPageChange(event: PaginatorState): void {
    const pageSize = pageSizes.find((candidate) => candidate === event.rows) ?? this.state().pageSize;
    if (pageSize !== this.state().pageSize) {
      this.update({ pageSize, page: 1 });
    } else {
      this.update({ page: (event.page ?? 0) + 1 }, false);
    }
  }

  protected clearSearch(): void {
    this.update({ search: '', page: 1 });
  }

  private reload(): void {
    this.version.update((version) => version + 1);
  }

  private async load(query: LevelsQuery): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const page = await this.levels.list(query);
      if (id !== this.requestId) {
        return;
      }
      // A page past the end, from an old link or after a delete: go to the last one.
      if (page.items.length === 0 && page.total > 0) {
        this.update({ page: Math.ceil(page.total / query.pageSize) });
        return;
      }
      this.result.set(page);
      this.failed.set(false);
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
