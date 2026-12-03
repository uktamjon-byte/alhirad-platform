import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'info' | 'warning' | 'error';

export interface ToastMessage {
  id: number;
  type: ToastType;
  /** A translation key, filled with `params`. */
  message: string;
  params?: Readonly<Record<string, unknown>>;
}

const maxVisible = 3;

/**
 * Feedback after an action finishes, shown by the `app-toast-host` in each interface's layout.
 * Holds only the visible toasts, never feature data.
 */
@Injectable({ providedIn: 'root' })
export class Toasts {
  private nextId = 0;
  private readonly items = signal<readonly ToastMessage[]>([]);

  readonly visible = this.items.asReadonly();

  success(message: string, params?: ToastMessage['params']): void {
    this.show('success', message, params);
  }

  info(message: string, params?: ToastMessage['params']): void {
    this.show('info', message, params);
  }

  warning(message: string, params?: ToastMessage['params']): void {
    this.show('warning', message, params);
  }

  error(message: string, params?: ToastMessage['params']): void {
    this.show('error', message, params);
  }

  dismiss(id: number): void {
    this.items.update((items) => items.filter((item) => item.id !== id));
  }

  private show(type: ToastType, message: string, params?: ToastMessage['params']): void {
    const toast: ToastMessage = { id: this.nextId++, type, message, params };
    // The oldest toast makes room for the newest.
    this.items.update((items) => [...items, toast].slice(-maxVisible));
  }
}
