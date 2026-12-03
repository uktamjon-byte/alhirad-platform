import { Component, inject } from '@angular/core';

import { ToastItem } from './toast-item';
import { Toasts } from './toasts';

// Rendered once per interface layout. The stack itself is a polite live region; warnings and errors
// are alerts of their own.
@Component({
  selector: 'app-toast-host',
  imports: [ToastItem],
  template: `
    @for (toast of toasts.visible(); track toast.id) {
      <app-toast-item [toast]="toast" (dismissed)="toasts.dismiss(toast.id)" />
    }
  `,
  styleUrl: './toast-host.scss',
  host: { 'aria-live': 'polite', 'aria-relevant': 'additions' }
})
export class ToastHost {
  protected readonly toasts = inject(Toasts);
}
