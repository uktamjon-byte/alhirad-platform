import { Component, input, linkedSignal, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Subject, debounceTime } from 'rxjs';

const searchDebounceMs = 300;

// The teacher search box. The page owns the search (in the URL); this only reports changes.
@Component({
  selector: 'app-teachers-toolbar',
  imports: [IconField, InputIcon, InputText, TranslocoPipe],
  templateUrl: './teachers-toolbar.html',
  host: { class: 'd-flex flex-wrap align-items-center gap-3' }
})
export class TeachersToolbar {
  readonly search = input.required<string>();
  readonly searchChange = output<string>();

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
