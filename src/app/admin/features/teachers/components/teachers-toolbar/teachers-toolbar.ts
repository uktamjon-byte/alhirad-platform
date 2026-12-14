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

import { GroupsFilter, TeacherOptions } from '../../data/teachers.models';

const searchDebounceMs = 300;

// The Teachers search box, the level filter, and the groups filter. The page owns the state (in the
// URL); this only reports changes. Level labels are data; the groups filter's labels are translated.
@Component({
  selector: 'app-teachers-toolbar',
  imports: [FormsModule, IconField, InputIcon, InputText, Select, SelectButton, TranslocoPipe],
  templateUrl: './teachers-toolbar.html',
  styleUrl: './teachers-toolbar.scss',
  host: { class: 'd-flex flex-wrap align-items-center gap-3' }
})
export class TeachersToolbar {
  private readonly transloco = inject(TranslocoService);

  readonly search = input.required<string>();
  readonly level = input.required<string | null>();
  readonly groups = input.required<GroupsFilter>();
  /** Null until loaded; the level filter stays empty meanwhile. */
  readonly options = input.required<TeacherOptions | null>();
  readonly searchChange = output<string>();
  readonly levelChange = output<string | null>();
  readonly groupsChange = output<GroupsFilter>();

  // Re-runs the translated options once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  protected readonly levelOptions = computed(() =>
    (this.options()?.levels ?? []).map((level) => ({
      value: level.id,
      label: `${level.code} · ${level.name}`
    }))
  );

  protected readonly groupsOptions = computed((): { value: GroupsFilter; label: string }[] => {
    this.translations();
    return [
      { value: 'all', label: this.transloco.translate('teachers.toolbar.allTeachers') },
      { value: 'none', label: this.transloco.translate('teachers.toolbar.withoutGroups') }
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
