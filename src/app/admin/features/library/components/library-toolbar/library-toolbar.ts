import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { Subject, debounceTime } from 'rxjs';

import { categories, formats, sortOptions } from '../../data/library-options';
import { LibraryState } from '../../data/library-url';
import { CategoryId, FormatFamily, LibraryView, SortOption } from '../../data/library.models';

const searchDebounceMs = 300;

interface Option<T> {
  value: T;
  label: string;
}

// The Library's search, filters, sort, and view switch, on PrimeNG inputs. The page owns the
// state (in the URL); this only reports changes.
@Component({
  selector: 'app-library-toolbar',
  imports: [FormsModule, IconField, InputIcon, InputText, Select, SelectButton, TranslocoPipe],
  templateUrl: './library-toolbar.html',
  styleUrl: './library-toolbar.scss',
  host: { class: 'd-flex flex-wrap align-items-center gap-3' }
})
export class LibraryToolbar {
  private readonly transloco = inject(TranslocoService);

  readonly state = input.required<LibraryState>();

  readonly searchChange = output<string>();
  readonly categoryChange = output<CategoryId | null>();
  readonly familyChange = output<FormatFamily | null>();
  readonly sortChange = output<SortOption>();
  readonly viewChange = output<LibraryView>();

  // Option labels are translated here, not in a template, so PrimeNG's type-ahead and screen
  // readers get real words. This re-runs once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  protected readonly categoryOptions = computed((): Option<CategoryId>[] => {
    this.translations();
    return categories.map((category) => ({
      value: category.id,
      label: this.transloco.translate(category.label)
    }));
  });

  protected readonly formatOptions = computed((): Option<FormatFamily>[] => {
    this.translations();
    return formats.map((format) => ({
      value: format.family,
      label: this.transloco.translate(format.label)
    }));
  });

  protected readonly sortChoices = computed((): Option<SortOption>[] => {
    this.translations();
    return sortOptions.map((option) => ({
      value: option.id,
      label: this.transloco.translate(option.label)
    }));
  });

  protected readonly viewOptions = computed((): (Option<LibraryView> & { icon: string })[] => {
    this.translations();
    return [
      { value: 'grid', icon: 'ti ti-layout-grid', label: this.transloco.translate('library.toolbar.grid') },
      { value: 'list', icon: 'ti ti-list', label: this.transloco.translate('library.toolbar.list') }
    ];
  });

  // Follows the URL (such as after Back), but keeps what the user is typing until it's sent.
  protected readonly searchText = linkedSignal(() => this.state().search);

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

  protected onView(view: LibraryView | null): void {
    // A select button can be clicked off; the view always has a value.
    if (view) {
      this.viewChange.emit(view);
    }
  }
}
