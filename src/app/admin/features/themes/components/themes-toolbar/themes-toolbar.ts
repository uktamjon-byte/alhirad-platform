import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Subject, debounceTime } from 'rxjs';

import {
  ThemeCategory,
  ThemeStatus,
  categoryLabels,
  statusLabels,
  themeCategories,
  themeStatuses
} from '../../data/themes.models';

const searchDebounceMs = 300;

// The Themes search box, and the category and status filters. The page owns the state (in the URL); this only
// reports changes.
@Component({
  selector: 'app-themes-toolbar',
  imports: [FormsModule, IconField, InputIcon, InputText, Select, TranslocoPipe],
  templateUrl: './themes-toolbar.html',
  styleUrl: './themes-toolbar.scss',
  host: { class: 'd-flex flex-wrap align-items-center gap-3' }
})
export class ThemesToolbar {
  private readonly transloco = inject(TranslocoService);

  readonly search = input.required<string>();
  readonly category = input.required<ThemeCategory | null>();
  readonly status = input.required<ThemeStatus | null>();
  readonly searchChange = output<string>();
  readonly categoryChange = output<ThemeCategory | null>();
  readonly statusChange = output<ThemeStatus | null>();

  // Option labels are translated here, so PrimeNG's type-ahead and screen readers get real words.
  // This re-runs once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  protected readonly categoryOptions = computed(() => {
    this.translations();
    return themeCategories.map((category) => ({
      value: category,
      label: this.transloco.translate(categoryLabels[category])
    }));
  });

  protected readonly statusOptions = computed(() => {
    this.translations();
    return themeStatuses.map((status) => ({
      value: status,
      label: this.transloco.translate(statusLabels[status])
    }));
  });

  // Follows the URL (such as after Back), but keeps what the user is typing until it's sent.
  protected readonly searchText = linkedSignal(() => this.search());

  private readonly typed = new Subject<string>();

  constructor() {
    this.typed
      .pipe(debounceTime(searchDebounceMs), takeUntilDestroyed())
      .subscribe((text) => this.searchChange.emit(text));
  }

  protected onSearchInput(text: string): void {
    this.searchText.set(text);
    this.typed.next(text);
  }
}
