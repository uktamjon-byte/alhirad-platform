import { Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbDropdown, NgbDropdownModule, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { Access } from '../../../../access/access';
import { Material } from '../../data/library.models';

export type MaterialAction = 'open' | 'download' | 'edit' | 'delete';

export interface MaterialActionEvent {
  material: Material;
  action: MaterialAction;
}

// The download button and the overflow menu, in a table row or on a grid card. The page performs
// the actions.
@Component({
  selector: 'app-material-actions',
  imports: [NgbDropdownModule, NgbTooltip, TranslocoPipe],
  templateUrl: './material-actions.html',
  styleUrl: './material-actions.scss',
  host: { class: 'd-inline-flex align-items-center gap-1' }
})
export class MaterialActions {
  protected readonly access = inject(Access);
  protected readonly showMenu = computed(() =>
    ['library:download', 'library:edit', 'library:delete'].some((target) => this.access.can(target))
  );

  readonly material = input.required<Material>();
  readonly action = output<MaterialAction>();

  // Close the menu first: a modal opened while it's still open leaves the menu's Esc handling
  // active, so Esc would close the menu and move focus out of the modal. Focus moves to the
  // toggle, so a modal closing later returns focus there rather than to a menu item that's gone.
  protected run(menu: NgbDropdown, toggle: HTMLElement, action: MaterialAction): void {
    menu.close();
    toggle.focus();
    this.action.emit(action);
  }

  // Sample items have no file. The button stays focusable, so its tooltip explains why it does
  // nothing, which a disabled button couldn't.
  protected download(): void {
    if (this.material().hasFile) {
      this.action.emit('download');
    }
  }
}
