import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import {
  formatFileSize,
  formatNumber,
  formatPercent,
  pluralKey
} from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import {
  acceptedExtensions,
  categories,
  extensionOf,
  familyOf,
  maxBatchSize,
  maxFileSize
} from '../../data/library-options';
import { CategoryId, FormatFamily } from '../../data/library.models';
import { LibraryService } from '../../data/library.service';
import { FormatTile } from '../format-tile/format-tile';

type QueueStatus = 'queued' | 'uploading' | 'done' | 'failed' | 'rejected';

interface Message {
  key: string;
  params?: Record<string, unknown>;
}

interface QueueItem {
  id: number;
  file: File;
  family: FormatFamily | null;
  status: QueueStatus;
  /** From 0 to 1. */
  progress: number;
  rejection?: Message;
  form: FormGroup<{ title: FormControl<string>; category: FormControl<CategoryId> }>;
}

// Files upload two at a time.
const concurrency = 2;
const maxTitleLength = 200;
let nextItemId = 0;

/**
 * The upload modal, opened by LibraryPage. Every way of closing it goes through `canClose()`,
 * which the page passes to NgbModal as `beforeDismiss`.
 */
@Component({
  selector: 'app-upload-dialog',
  imports: [FormatTile, ReactiveFormsModule, TranslocoPipe],
  templateUrl: './upload-dialog.html',
  styleUrl: './upload-dialog.scss',
  host: {
    '(dragenter)': 'onDragEnter($event)',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave($event)',
    '(drop)': 'onDrop($event)',
    // A file dropped outside the dialog (on the backdrop) must not open in the browser tab.
    '(document:dragover)': '$event.preventDefault()',
    '(document:drop)': '$event.preventDefault()'
  }
})
export class UploadDialog {
  private readonly modal = inject(NgbActiveModal);
  private readonly library = inject(LibraryService);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);
  private readonly preferences = inject(Preferences);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly categories = categories;
  protected readonly accept = acceptedExtensions.join(',');

  protected readonly items = signal<readonly QueueItem[]>([]);
  protected readonly running = signal(false);
  protected readonly stopping = signal(false);
  protected readonly dragging = signal(false);
  private dragDepth = 0;
  private announced = false;

  /** Rows that an Upload click would send: new ones and failed ones. */
  protected readonly pending = computed(() =>
    this.items().filter((item) => item.status === 'queued' || item.status === 'failed')
  );
  protected readonly doneCount = computed(
    () => this.items().filter((item) => item.status === 'done').length
  );
  protected readonly uploadable = computed(
    () => this.items().filter((item) => item.status !== 'rejected').length
  );

  protected readonly startLabel = computed((): Message => {
    const pending = this.pending();
    if (pending.length > 0 && pending.every((item) => item.status === 'failed')) {
      return { key: 'library.upload.retryFailed' };
    }
    const language = this.preferences.language();
    return {
      key: pluralKey(pending.length, language, {
        one: 'library.upload.startOne',
        few: 'library.upload.startFew',
        many: 'library.upload.startMany',
        other: 'library.upload.startOther'
      }),
      params: { count: formatNumber(pending.length, language) }
    };
  });

  protected readonly limits = computed(() => {
    const language = this.preferences.language();
    return {
      formats: acceptedExtensions.map((extension) => extension.slice(1).toUpperCase()).join(', '),
      size: formatFileSize(maxFileSize, language),
      count: formatNumber(maxBatchSize, language)
    };
  });

  protected readonly summary = computed(() => {
    const language = this.preferences.language();
    return {
      done: formatNumber(this.doneCount(), language),
      total: formatNumber(this.uploadable(), language)
    };
  });

  /** Adds files to the queue, rejecting those that fail the client checks. */
  addFiles(files: Iterable<File>): void {
    if (this.running()) {
      return;
    }
    const language = this.preferences.language();
    let room = maxBatchSize - this.uploadable();
    const added = [...files].map((file): QueueItem => {
      const family = familyOf(file.name);
      let rejection: Message | undefined;
      if (!family) {
        rejection = { key: 'library.upload.errors.unsupported' };
      } else if (file.size === 0) {
        rejection = { key: 'library.upload.errors.empty' };
      } else if (file.size > maxFileSize) {
        rejection = {
          key: 'library.upload.errors.tooLarge',
          params: { size: formatFileSize(maxFileSize, language) }
        };
      } else if (room <= 0) {
        rejection = {
          key: 'library.upload.errors.tooMany',
          params: { count: formatNumber(maxBatchSize, language) }
        };
      } else {
        room--;
      }
      return this.createItem(file, family, rejection);
    });
    this.items.update((items) => [...items, ...added]);
  }

  /** Whether the dialog may close now; asks first when unsent files would be lost. */
  async canClose(): Promise<boolean> {
    if (this.running()) {
      return false;
    }
    const close = this.pending().length === 0 || (await this.dialogs.confirmDiscard());
    if (close) {
      this.announceUploads();
    }
    return close;
  }

  protected close(): void {
    this.modal.dismiss();
  }

  protected onPicked(input: HTMLInputElement): void {
    this.addFiles(input.files ?? []);
    // Clear it, so choosing the same file again still fires `change`.
    input.value = '';
  }

  protected remove(id: number): void {
    this.items.update((items) => items.filter((item) => item.id !== id));
    // The focused button is gone with its row.
    this.focusAfterRender('choose');
  }

  protected setCategoryForAll(value: string): void {
    const category = categories.find((candidate) => candidate.id === value)?.id;
    if (category) {
      this.pending().forEach((item) => item.form.controls.category.setValue(category));
    }
  }

  protected percent(item: QueueItem): string {
    return formatPercent(item.progress, this.preferences.language());
  }

  protected progressValue(item: QueueItem): number {
    return Math.round(item.progress * 100);
  }

  protected size(item: QueueItem): string {
    return formatFileSize(item.file.size, this.preferences.language());
  }

  protected titleError(item: QueueItem): Message | null {
    const control = item.form.controls.title;
    // `invalid`, not `!valid`: a disabled control (while uploading or once done) is neither.
    if (!control.touched || !control.invalid) {
      return null;
    }
    return control.hasError('required')
      ? { key: 'forms.errors.required' }
      : { key: 'forms.errors.maxLength', params: { max: maxTitleLength } };
  }

  protected async start(): Promise<void> {
    const batch = this.pending();
    const invalid = batch.find((item) => item.form.invalid);
    if (invalid) {
      batch.forEach((item) => item.form.markAllAsTouched());
      this.host.nativeElement.querySelector<HTMLElement>(`#upload-title-${invalid.id}`)?.focus();
      return;
    }

    this.running.set(true);
    this.stopping.set(false);
    // The footer buttons swap while running; without this, focus falls to the page body, where
    // NgbModal no longer hears Esc.
    this.focusAfterRender('stop');
    batch.forEach((item) => {
      item.form.disable();
      this.patch(item.id, { status: 'queued', progress: 0 });
    });

    const queue = [...batch];
    const worker = async (): Promise<void> => {
      for (let item = queue.shift(); item && !this.stopping(); item = queue.shift()) {
        await this.uploadOne(item);
      }
    };
    await Promise.all(Array.from({ length: concurrency }, worker));

    this.running.set(false);
    this.stopping.set(false);
    this.pending().forEach((item) => item.form.enable());

    if (this.pending().length === 0 && this.doneCount() > 0) {
      this.announceUploads();
      this.modal.close(this.doneCount());
    } else {
      this.focusAfterRender('start');
    }
  }

  /** Stops files that haven't started; those uploading finish. */
  protected stop(): void {
    this.stopping.set(true);
  }

  protected onDragEnter(event: DragEvent): void {
    if (this.carriesFiles(event)) {
      event.preventDefault();
      this.dragDepth++;
      this.dragging.set(!this.running());
    }
  }

  protected onDragOver(event: DragEvent): void {
    if (this.carriesFiles(event)) {
      event.preventDefault();
      event.dataTransfer!.dropEffect = this.running() ? 'none' : 'copy';
    }
  }

  protected onDragLeave(event: DragEvent): void {
    if (this.carriesFiles(event)) {
      this.dragDepth = Math.max(0, this.dragDepth - 1);
      if (this.dragDepth === 0) {
        this.dragging.set(false);
      }
    }
  }

  protected onDrop(event: DragEvent): void {
    if (this.carriesFiles(event)) {
      event.preventDefault();
      this.dragDepth = 0;
      this.dragging.set(false);
      this.addFiles(event.dataTransfer?.files ?? []);
    }
  }

  /** Focuses the control marked `data-focus="…"`, falling back to Close or Cancel. */
  private focusAfterRender(target: 'stop' | 'start' | 'choose'): void {
    afterNextRender(
      () => {
        const root = this.host.nativeElement;
        const element =
          root.querySelector<HTMLElement>(`[data-focus="${target}"]:not(:disabled)`) ??
          root.querySelector<HTMLElement>('[data-focus="close"]');
        element?.focus();
      },
      { injector: this.injector }
    );
  }

  private carriesFiles(event: DragEvent): boolean {
    return event.dataTransfer?.types.includes('Files') ?? false;
  }

  private async uploadOne(item: QueueItem): Promise<void> {
    this.patch(item.id, { status: 'uploading', progress: 0 });
    try {
      await this.library.upload(item.file, item.form.getRawValue(), (progress) =>
        this.patch(item.id, { progress })
      );
      this.patch(item.id, { status: 'done', progress: 1 });
    } catch {
      this.patch(item.id, { status: 'failed' });
    }
  }

  private patch(id: number, changes: Partial<QueueItem>): void {
    this.items.update((items) => items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }

  // One toast for the files uploaded in this dialog, however it closes.
  private announceUploads(): void {
    const count = this.doneCount();
    if (this.announced || count === 0) {
      return;
    }
    this.announced = true;
    const language = this.preferences.language();
    this.toasts.success(
      pluralKey(count, language, {
        one: 'library.upload.successOne',
        few: 'library.upload.successFew',
        many: 'library.upload.successMany',
        other: 'library.upload.successOther'
      }),
      { count: formatNumber(count, language) }
    );
  }

  private createItem(file: File, family: FormatFamily | null, rejection?: Message): QueueItem {
    const extension = extensionOf(file.name);
    const title = extension ? file.name.slice(0, -(extension.length + 1)) : file.name;
    const form = new FormGroup({
      title: new FormControl(title.slice(0, maxTitleLength), {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(maxTitleLength)]
      }),
      category: new FormControl<CategoryId>(
        family === 'presentation' ? 'presentations' : 'other',
        { nonNullable: true }
      )
    });
    if (rejection) {
      form.disable();
    }
    return {
      id: nextItemId++,
      file,
      family,
      status: rejection ? 'rejected' : 'queued',
      progress: 0,
      rejection,
      form
    };
  }
}
