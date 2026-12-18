import { Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { Access } from '../../../../access/access';
import { Teacher } from '../../data/teachers.models';

// Edit and Delete icon buttons in a table row, with no overflow menu (01-design-system.md, B8).
// Edit is a link to the edit page; the page performs the delete.
@Component({
  selector: 'app-teacher-actions',
  imports: [NgbTooltip, RouterLink, TranslocoPipe],
  templateUrl: './teacher-actions.html',
  host: { class: 'd-inline-flex align-items-center gap-1' }
})
export class TeacherActions {
  protected readonly access = inject(Access);
  readonly teacher = input.required<Teacher>();
  readonly delete = output<void>();
}
