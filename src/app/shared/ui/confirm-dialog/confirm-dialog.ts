import { Injectable, Injector, inject } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { ConfirmDialogContent } from './confirm-dialog-content';
import { AlertOptions, ConfirmOptions, DIALOG_CONFIG, DialogConfig } from './dialog-config';

export type { AlertOptions, ConfirmOptions, DialogTone } from './dialog-config';

let nextId = 0;

/**
 * Confirmations and alerts. Provided on each interface's route, never in the root: NgbModal creates
 * its content with the root injector, where Transloco doesn't exist, so the dialog has to pass the
 * route's injector instead. Feature modals opened with NgbModal need the same `injector` option.
 */
@Injectable()
export class ConfirmDialog {
  private readonly modal = inject(NgbModal);
  private readonly injector = inject(Injector);

  /** Resolves `true` when confirmed (after `action` succeeds), `false` when cancelled. */
  confirm(options: ConfirmOptions): Promise<boolean> {
    return this.open({ ...options, kind: 'confirm', tone: options.tone ?? 'primary' });
  }

  async alert(options: AlertOptions): Promise<void> {
    await this.open({ ...options, kind: 'alert', tone: 'primary', confirmLabel: 'common.ok' });
  }

  /** Asked before closing a dirty form, in a modal or on a page. */
  confirmDiscard(): Promise<boolean> {
    return this.confirm({
      title: 'common.discardChanges.title',
      message: 'common.discardChanges.message',
      confirmLabel: 'common.discardChanges.confirm',
      tone: 'danger'
    });
  }

  private open(options: Omit<DialogConfig, 'id'>): Promise<boolean> {
    const config: DialogConfig = { ...options, id: `app-dialog-${nextId++}` };
    const ref = this.modal.open(ConfirmDialogContent, {
      centered: true,
      ariaLabelledBy: `${config.id}-title`,
      ariaDescribedBy: `${config.id}-message`,
      injector: Injector.create({
        providers: [{ provide: DIALOG_CONFIG, useValue: config }],
        parent: this.injector
      }),
      // Esc and the backdrop can't close the dialog while its action runs.
      beforeDismiss: () => !(ref.componentInstance as ConfirmDialogContent).busy()
    });
    const result = ref.result.then(
      () => true,
      () => false
    );
    // Resolves once the modal is gone and NgbModal has restored focus, so a caller that moves
    // focus afterwards (when the trigger was removed, say) has the last word.
    return new Promise((resolve) => ref.hidden.subscribe({ complete: () => void result.then(resolve) }));
  }
}
