import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Subject, debounceTime } from 'rxjs';

import { StudentOptions, noGroup } from '../../data/students.models';

const searchDebounceMs = 300;

// The Students search box, and the group, level, and teacher filters. The page owns the state (in
// the URL); this only reports changes. Option labels are data (group, level, and teacher names),
// except "Not in a group", which is translated here.
@Component({
  selector: 'app-students-toolbar',
  imports: [FormsModule, IconField, InputIcon, InputText, Select, TranslocoPipe],
  templateUrl: './students-toolbar.html',
  styleUrl: './students-toolbar.scss',
  host: { class: 'd-flex flex-wrap align-items-center gap-3' }
})
export class StudentsToolbar {
  private readonly transloco = inject(TranslocoService);

  readonly search = input.required<string>();
  readonly group = input.required<string | null>();
  readonly level = input.required<string | null>();
  readonly teacher = input.required<string | null>();
  /** Null until loaded; the filters stay empty meanwhile. */
  readonly options = input.required<StudentOptions | null>();
  readonly searchChange = output<string>();
  readonly groupChange = output<string | null>();
  readonly levelChange = output<string | null>();
  readonly teacherChange = output<string | null>();

  // Re-runs the translated option once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  // "Not in a group" first, to find students who still need one, then the groups by name.
  protected readonly groupOptions = computed(() => {
    this.translations();
    return [
      { value: noGroup, label: this.transloco.translate('students.toolbar.noGroup') },
      ...(this.options()?.groups ?? []).map((group) => ({ value: group.id, label: group.name }))
    ];
  });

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
