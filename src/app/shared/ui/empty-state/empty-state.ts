import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/**
 * The empty, no-results, and error states of a data view. Text inputs are translation keys; actions
 * such as Create, Clear filters, or Try again are projected and handled by the feature.
 */
@Component({
  selector: 'app-empty-state',
  imports: [TranslocoPipe],
  templateUrl: './empty-state.html',
  styleUrl: './empty-state.scss',
  host: {
    class: 'd-flex flex-column align-items-center text-center py-5 px-3',
    '[attr.role]': "variant() === 'error' ? 'alert' : null"
  }
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly message = input<string>();
  readonly params = input<Readonly<Record<string, unknown>>>();
  readonly variant = input<'empty' | 'error'>('empty');
  /** A full Tabler class written as a literal, such as 'ti-books', so the icon checker sees it. */
  readonly icon = input<string>();

  protected readonly iconClass = computed(
    () => this.icon() ?? (this.variant() === 'error' ? 'ti-alert-circle' : 'ti-inbox')
  );
}
