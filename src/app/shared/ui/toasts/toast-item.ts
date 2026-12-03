import { Component, DestroyRef, computed, effect, inject, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { ToastMessage, ToastType } from './toasts';

const autoDismissMs = 5000;

const styles: Readonly<Record<ToastType, { icon: string; label: string }>> = {
  success: { icon: 'ti-circle-check', label: 'bg-label-success' },
  info: { icon: 'ti-info-circle', label: 'bg-label-info' },
  warning: { icon: 'ti-alert-triangle', label: 'bg-label-warning' },
  error: { icon: 'ti-alert-circle', label: 'bg-label-danger' }
};

// Plain Bootstrap toast markup rather than NgbToast, which marks every toast role="alert" and has
// no way to pause its timer.
@Component({
  selector: 'app-toast-item',
  imports: [TranslocoPipe],
  templateUrl: './toast-item.html',
  styleUrl: './toast-item.scss',
  host: {
    class: 'toast show',
    'aria-atomic': 'true',
    '[attr.role]': "persistent() ? 'alert' : null",
    '(pointerenter)': 'hovered.set(true)',
    '(pointerleave)': 'hovered.set(false)',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'focused.set(false)'
  }
})
export class ToastItem {
  readonly toast = input.required<ToastMessage>();
  readonly dismissed = output<void>();

  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  protected readonly style = computed(() => styles[this.toast().type]);
  // Warnings and errors stay until the user closes them.
  protected readonly persistent = computed(
    () => this.toast().type === 'warning' || this.toast().type === 'error'
  );

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    // Hover and focus pause the countdown, and leaving restarts it in full.
    effect(() => {
      clearTimeout(this.timer);
      if (!this.persistent() && !this.hovered() && !this.focused()) {
        this.timer = setTimeout(() => this.dismissed.emit(), autoDismissMs);
      }
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }
}
