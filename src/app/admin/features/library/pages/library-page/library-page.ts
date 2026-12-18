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
import { EditMaterialDialog } from '../../components/edit-material-dialog/edit-material-dialog';
import { LibraryGrid } from '../../components/library-grid/library-grid';
import { LibraryTable } from '../../components/library-table/library-table';
import { LibraryToolbar } from '../../components/library-toolbar/library-toolbar';
import { MaterialActionEvent } from '../../components/material-actions/material-actions';
import { UploadDialog } from '../../components/upload-dialog/upload-dialog';
import { LibraryState, hasFilters, readState, writeState } from '../../data/library-url';
import { LibraryQuery, Material, MaterialPage, pageSizes } from '../../data/library.models';
import { LibraryService } from '../../data/library.service';

@Component({
  selector: 'app-library-page',
  imports: [
    EmptyState,
    LibraryGrid,
    LibraryTable,
    LibraryToolbar,
    AdminPageHeader,
    PaginatorModule,
    TranslocoPipe
  ],
  templateUrl: './library-page.html',
  styleUrl: './library-page.scss',
  host: {
    class: 'd-block',
    '(dragenter)': 'onDragEnter($event)',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave($event)',
    '(drop)': 'onDrop($event)'
  }
})
export class LibraryPage {
  protected readonly access = inject(Access);
  private readonly library = inject(LibraryService);
  private readonly preferences = inject(Preferences);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly modal = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);
  private readonly results = viewChild.required<ElementRef<HTMLElement>>('results');

  /** The URL is the source of truth for search, filters, sort, page, and view. */
  protected readonly state = toSignal(this.route.queryParamMap.pipe(map(readState)), {
    requireSync: true
  });

  // Everything but the view, so switching between grid and list doesn't fetch again.
  private readonly query = computed<LibraryQuery>(
    () => {
      const { view: _view, ...query } = this.state();
      return query;
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) }
  );

  protected readonly pageSizes = [...pageSizes];

  // "Showing 1–12 of 40", with numbers in the interface language.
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
  protected readonly result = signal<MaterialPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly filtered = computed(() => hasFilters(this.state()));

  // Announced to screen readers after each search or filter change.
  protected readonly resultCount = computed(() => {
    const total = this.result()?.total ?? 0;
    const language = this.preferences.language();
    const key = pluralKey(total, language, {
      one: 'library.resultCountOne',
      few: 'library.resultCountFew',
      many: 'library.resultCountMany',
      other: 'library.resultCountOther'
    });
    return { key, count: formatNumber(total, language) };
  });

  /** Files are being dragged over the page. */
  protected readonly dragging = signal(false);
  private dragDepth = 0;

  private requestId = 0;

  constructor() {
    effect(() => {
      const query = this.query();
      // Loads again after uploads and other changes, even while a dialog is open.
      this.library.version();
      untracked(() => void this.load(query));
    });
  }

  protected onAction({ material, action }: MaterialActionEvent): void {
    switch (action) {
      case 'open':
        this.openFile(material);
        break;
      case 'download':
        this.downloadFile(material);
        break;
      case 'edit':
        this.edit(material);
        break;
      case 'delete':
        void this.deleteOne(material);
        break;
    }
  }

  private edit(material: Material): void {
    const ref = this.modal.open(EditMaterialDialog, {
      centered: true,
      backdrop: 'static',
      ariaLabelledBy: 'edit-material-title-heading',
      injector: this.injector,
      beforeDismiss: () => (ref.componentInstance as EditMaterialDialog).canClose()
    });
    (ref.componentInstance as EditMaterialDialog).edit(material);
    ref.result.then(
      () => this.toasts.success('library.edit.success'),
      () => undefined
    );
  }

  private async deleteOne(material: Material): Promise<void> {
    const deleted = await this.dialogs.confirm({
      title: 'library.delete.title',
      message: 'library.delete.message',
      params: { title: material.title },
      confirmLabel: 'library.actions.delete',
      tone: 'danger',
      action: () => this.library.remove([material.id])
    });
    if (deleted) {
      this.toasts.success('library.delete.success', { title: material.title });
      // The row and its menu are gone, so focus would otherwise fall to the body.
      this.focusResults();
    }
  }

  // Opens in a new tab, in the browser's own viewer.
  private openFile(material: Material): void {
    const file = this.library.fileFor(material.id);
    if (!file) {
      return;
    }
    const url = URL.createObjectURL(file);
    window.open(url, '_blank', 'noopener');
    // The new tab has read the file long before this.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  private downloadFile(material: Material): void {
    const file = this.library.fileFor(material.id);
    if (!file) {
      return;
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = material.fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url));
  }

  protected openUpload(files: readonly File[] = []): void {
    if (this.modal.hasOpenModals()) {
      return;
    }
    const ref = this.modal.open(UploadDialog, {
      size: 'lg',
      scrollable: true,
      backdrop: 'static',
      ariaLabelledBy: 'upload-dialog-title',
      // NgbModal would otherwise use the root injector, without Transloco or LibraryService.
      injector: this.injector,
      beforeDismiss: () => (ref.componentInstance as UploadDialog).canClose()
    });
    (ref.componentInstance as UploadDialog).addFiles(files);
  }

  protected onDragEnter(event: DragEvent): void {
    if (carriesFiles(event) && this.access.can('library:upload')) {
      event.preventDefault();
      this.dragDepth++;
      this.dragging.set(true);
    }
  }

  protected onDragOver(event: DragEvent): void {
    if (carriesFiles(event) && this.access.can('library:upload')) {
      event.preventDefault();
      event.dataTransfer!.dropEffect = 'copy';
    }
  }

  protected onDragLeave(event: DragEvent): void {
    if (carriesFiles(event)) {
      this.dragDepth = Math.max(0, this.dragDepth - 1);
      if (this.dragDepth === 0) {
        this.dragging.set(false);
      }
    }
  }

  protected onDrop(event: DragEvent): void {
    if (carriesFiles(event) && this.access.can('library:upload')) {
      event.preventDefault();
      this.dragDepth = 0;
      this.dragging.set(false);
      this.openUpload([...(event.dataTransfer?.files ?? [])]);
    }
  }

  protected retry(): void {
    void this.load(this.query());
  }

  // Search, filters, sort, and page size replace the history entry, so typing doesn't fill it.
  // Page and view changes push one, so Back returns to them.
  protected update(changes: Partial<LibraryState>, replaceUrl = true): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: writeState({ ...this.state(), ...changes }),
      replaceUrl
    });
  }

  // A new page pushes a history entry, so Back returns to it. A new page size starts again at
  // page 1 and replaces the entry, like the filters.
  protected onPageChange(event: PaginatorState): void {
    const pageSize = pageSizes.find((candidate) => candidate === event.rows) ?? this.state().pageSize;
    if (pageSize !== this.state().pageSize) {
      this.update({ pageSize, page: 1 });
    } else {
      this.update({ page: (event.page ?? 0) + 1 }, false);
    }
  }

  protected clearFilters(): void {
    this.update({ search: '', category: null, family: null, page: 1 });
  }

  private focusResults(): void {
    afterNextRender(() => this.results().nativeElement.focus({ preventScroll: true }), {
      injector: this.injector
    });
  }

  private async load(query: LibraryQuery): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const page = await this.library.list(query);
      if (id !== this.requestId) {
        return;
      }
      // A page past the end, from an old link or after the total shrank: go to the last one.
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

function carriesFiles(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes('Files') ?? false;
}
