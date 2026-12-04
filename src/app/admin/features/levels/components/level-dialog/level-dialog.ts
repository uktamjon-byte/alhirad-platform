import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { FormField } from '../../../../../shared/ui/form-field/form-field';
import { DuplicateCodeError, Level, levelLimits } from '../../data/levels.models';
import { LevelsService } from '../../data/levels.service';

// Fields in the order they appear, so an invalid submit can focus the first invalid one.
const fieldIds = {
  code: 'level-code',
  order: 'level-order',
  name: 'level-name',
  description: 'level-description'
} as const;

/**
 * Creates a level, or edits one passed to `edit()`. The page passes `canClose()` to NgbModal as
 * `beforeDismiss`, and the dialog resolves with the saved level.
 */
@Component({
  selector: 'app-level-dialog',
  imports: [FormField, ReactiveFormsModule, TranslocoPipe],
  templateUrl: './level-dialog.html'
})
export class LevelDialog {
  private readonly modal = inject(NgbActiveModal);
  private readonly levels = inject(LevelsService);
  private readonly dialogs = inject(ConfirmDialog);

  protected readonly ids = fieldIds;
  protected readonly limits = levelLimits;
  protected readonly editing = signal(false);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);
  private level: Level | undefined;

  protected readonly form = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(levelLimits.code)]
    }),
    order: new FormControl(this.levels.nextOrder(), {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.min(levelLimits.orderMin),
        Validators.max(levelLimits.orderMax),
        Validators.pattern(/^\d+$/)
      ]
    }),
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(levelLimits.name)]
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(levelLimits.description)]
    })
  });

  edit(level: Level): void {
    this.level = level;
    this.editing.set(true);
    this.form.reset({
      code: level.code,
      order: level.order,
      name: level.name,
      description: level.description
    });
  }

  async canClose(): Promise<boolean> {
    if (this.saving()) {
      return false;
    }
    return !this.form.dirty || this.dialogs.confirmDiscard();
  }

  protected cancel(): void {
    this.modal.dismiss();
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalid();
      return;
    }
    this.saving.set(true);
    this.failed.set(false);
    this.form.disable();
    const changes = this.form.getRawValue();
    try {
      const saved = this.level
        ? await this.levels.update(this.level.id, changes)
        : await this.levels.create(changes);
      this.modal.close(saved);
    } catch (error) {
      this.saving.set(false);
      // Enabling runs the validators again, so the server's error is set after it.
      this.form.enable();
      if (error instanceof DuplicateCodeError) {
        this.form.controls.code.setErrors({ codeTaken: true });
        this.form.controls.code.markAsTouched();
        this.focus(fieldIds.code);
      } else {
        this.failed.set(true);
      }
    }
  }

  private focusFirstInvalid(): void {
    const first = (Object.keys(fieldIds) as (keyof typeof fieldIds)[]).find(
      (name) => this.form.controls[name].invalid
    );
    if (first) {
      this.focus(fieldIds[first]);
    }
  }

  private focus(id: string): void {
    document.getElementById(id)?.focus();
  }
}
