import { Component, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { DIALOG_CONFIG } from './dialog-config';

// Opened only by the ConfirmDialog service.
@Component({
  selector: 'app-confirm-dialog-content',
  imports: [TranslocoPipe],
  templateUrl: './confirm-dialog-content.html'
})
export class ConfirmDialogContent {
  private readonly modal = inject(NgbActiveModal);

  protected readonly config = inject(DIALOG_CONFIG);
  protected readonly failed = signal(false);
  readonly busy = signal(false);

  protected async confirm(): Promise<void> {
    const action = this.config.action;
    if (!action) {
      this.modal.close();
      return;
    }
    this.busy.set(true);
    this.failed.set(false);
    try {
      await action();
      this.modal.close();
    } catch {
      this.failed.set(true);
      this.busy.set(false);
    }
  }

  protected dismiss(): void {
    if (!this.busy()) {
      this.modal.dismiss();
    }
  }
}
