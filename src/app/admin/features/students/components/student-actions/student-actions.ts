import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { Student } from '../../data/students.models';

// Edit and Delete icon buttons in a table row, with no overflow menu (01-design-system.md, B8).
// Edit is a link to the edit page; the page performs the delete.
@Component({
  selector: 'app-student-actions',
  imports: [NgbTooltip, RouterLink, TranslocoPipe],
  templateUrl: './student-actions.html',
  host: { class: 'd-inline-flex align-items-center gap-1' }
})
export class StudentActions {
  readonly student = input.required<Student>();
  readonly delete = output<void>();
}
