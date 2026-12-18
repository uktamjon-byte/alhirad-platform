import { Component, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { Access } from '../../../../access/access';
import { Role } from '../../data/roles.models';

export type RoleAction = 'edit' | 'delete';

export interface RoleActionEvent {
  role: Role;
  action: RoleAction;
}

// Edit and Delete icon buttons for a custom role's row. System roles have no actions (D2), so the
// table doesn't render this for them. The page performs the actions.
@Component({
  selector: 'app-role-actions',
  imports: [NgbTooltip, TranslocoPipe],
  templateUrl: './role-actions.html',
  host: { class: 'd-inline-flex align-items-center gap-1 ms-1' }
})
export class RoleActions {
  protected readonly access = inject(Access);
  readonly name = input.required<string>();
  readonly action = output<RoleAction>();
}
