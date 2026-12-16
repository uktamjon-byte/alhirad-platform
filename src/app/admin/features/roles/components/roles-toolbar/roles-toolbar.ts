import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Subject, debounceTime } from 'rxjs';

import { RoleTypeFilter } from '../../data/roles.models';

const searchDebounceMs = 300;

// The Roles search box and type filter. The page owns the state (in the URL); this only reports
// changes.
@Component({
  selector: 'app-roles-toolbar',
  imports: [FormsModule, IconField, InputIcon, InputText, Select, TranslocoPipe],
  templateUrl: './roles-toolbar.html',
  styleUrl: './roles-toolbar.scss',
  host: { class: 'd-flex flex-wrap align-items-center gap-3' }
})
export class RolesToolbar {
  private readonly transloco = inject(TranslocoService);

  readonly search = input.required<string>();
  readonly type = input.required<RoleTypeFilter>();
  readonly searchChange = output<string>();
  readonly typeChange = output<RoleTypeFilter>();

  // Re-runs the translated options once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  protected readonly typeOptions = computed((): { value: RoleTypeFilter; label: string }[] => {
    this.translations();
    return [
      { value: 'system', label: this.transloco.translate('rolesPage.toolbar.system') },
      { value: 'custom', label: this.transloco.translate('rolesPage.toolbar.custom') }
    ];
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
