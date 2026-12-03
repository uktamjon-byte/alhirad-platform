import { Component, computed, input } from '@angular/core';

import { formatInfo } from '../../data/library-options';
import { FormatFamily } from '../../data/library.models';

// Decorative: the extension is always shown as text next to it.
@Component({
  selector: 'app-format-tile',
  template: `<i class="ti" [class]="info().icon"></i>`,
  host: {
    class: 'avatar rounded',
    'aria-hidden': 'true',
    '[class]': 'info().tone',
    '[class.avatar-lg]': "size() === 'lg'",
    '[class.fs-4]': "size() === 'md'"
  }
})
export class FormatTile {
  readonly family = input.required<FormatFamily>();
  readonly size = input<'md' | 'lg'>('md');

  protected readonly info = computed(() => formatInfo(this.family()));
}
