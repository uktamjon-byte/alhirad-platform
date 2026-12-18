import { Component, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { Access } from '../../../../access/access';
import { Level, levelLabel } from '../../data/levels.models';

export type LevelAction = 'edit' | 'delete';

export interface LevelActionEvent {
  level: Level;
  action: LevelAction;
}

// Edit and Delete icon buttons in a table row, with no overflow menu: a row with only these two
// actions has room for both (01-design-system.md, B8). The page performs the actions.
@Component({
  selector: 'app-level-actions',
  imports: [NgbTooltip, TranslocoPipe],
  templateUrl: './level-actions.html',
  host: { class: 'd-inline-flex align-items-center gap-1' }
})
export class LevelActions {
  protected readonly access = inject(Access);
  readonly level = input.required<Level>();
  readonly action = output<LevelAction>();

  protected readonly levelLabel = levelLabel;
}
