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
  actionLabels,
  permissionModules,
  targetActions
} from '../../../../access/permission-targets';
import { PermissionsState } from '../../data/permissions-url';

const searchDebounceMs = 300;

// The Permissions search box and filters. The page owns the state (in the URL); this only reports
// changes.
@Component({
  selector: 'app-permissions-toolbar',
  imports: [FormsModule, IconField, InputIcon, InputText, Select, TranslocoPipe],
  templateUrl: './permissions-toolbar.html',
  styleUrl: './permissions-toolbar.scss',
  host: { class: 'd-flex flex-wrap align-items-center gap-3' }
})
export class PermissionsToolbar {
  private readonly transloco = inject(TranslocoService);

  readonly state = input.required<PermissionsState>();
  readonly stateChange = output<Partial<PermissionsState>>();

  // Re-runs the translated options once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  protected readonly moduleOptions = computed(() => {
    this.translations();
    return permissionModules.map(({ id, label }) => ({
      value: id,
      label: this.transloco.translate<string>(label)
    }));
  });

  protected readonly actionOptions = computed(() => {
    this.translations();
    return targetActions.map((action) => ({
      value: action,
      label: this.transloco.translate<string>(actionLabels[action])
    }));
  });

  // Follows the URL (such as after Back), but keeps what the user is typing until it's sent.
  protected readonly searchText = linkedSignal(() => this.state().search);

  private readonly typed = new Subject<string>();

  constructor() {
    this.typed
      .pipe(debounceTime(searchDebounceMs), takeUntilDestroyed())
      .subscribe((search) => this.stateChange.emit({ search }));
  }

  protected onSearchInput(text: string): void {
    this.searchText.set(text);
    this.typed.next(text);
  }
}
