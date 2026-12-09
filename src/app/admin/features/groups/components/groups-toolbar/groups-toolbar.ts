import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Subject, debounceTime } from 'rxjs';

import { GroupOptions } from '../../data/groups.models';

const searchDebounceMs = 300;

// The Groups search box, and the level and teacher filters. The page owns the state (in the URL);
// this only reports changes. Option labels are data (level codes and names, teacher names), so they
// need no translation.
@Component({
  selector: 'app-groups-toolbar',
  imports: [FormsModule, IconField, InputIcon, InputText, Select, TranslocoPipe],
  templateUrl: './groups-toolbar.html',
  styleUrl: './groups-toolbar.scss',
  host: { class: 'd-flex flex-wrap align-items-center gap-3' }
})
export class GroupsToolbar {
  readonly search = input.required<string>();
  readonly level = input.required<string | null>();
  readonly teacher = input.required<string | null>();
  /** Null until loaded; the filters stay empty meanwhile. */
  readonly options = input.required<GroupOptions | null>();
  readonly searchChange = output<string>();
  readonly levelChange = output<string | null>();
  readonly teacherChange = output<string | null>();

  protected readonly levelOptions = computed(() =>
    (this.options()?.levels ?? []).map((level) => ({
      value: level.id,
      label: `${level.code} · ${level.name}`
    }))
  );

  protected readonly teacherOptions = computed(() =>
    (this.options()?.teachers ?? []).map((teacher) => ({ value: teacher.id, label: teacher.name }))
  );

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
