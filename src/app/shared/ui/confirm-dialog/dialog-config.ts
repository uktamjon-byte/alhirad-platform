import { InjectionToken } from '@angular/core';

export type DialogTone = 'primary' | 'danger';

export interface ConfirmOptions {
  /** Translation keys. `params` fills both title and message, such as an item's name. */
  title: string;
  message: string;
  params?: Readonly<Record<string, unknown>>;
  confirmLabel: string;
  tone?: DialogTone;
  /**
   * Runs when the user confirms, with the confirm button busy and the dialog locked. The dialog
   * closes when it resolves, and stays open with an error when it rejects.
   */
  action?: () => Promise<void>;
}

export type AlertOptions = Pick<ConfirmOptions, 'title' | 'message' | 'params'>;

export interface DialogConfig extends ConfirmOptions {
  id: string;
  kind: 'confirm' | 'alert';
  tone: DialogTone;
}

export const DIALOG_CONFIG = new InjectionToken<DialogConfig>('DIALOG_CONFIG');
