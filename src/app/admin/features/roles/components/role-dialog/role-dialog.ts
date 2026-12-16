import { Component, Injector, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { FormField } from '../../../../../shared/ui/form-field/form-field';
import { DuplicateNameError, Role, roleLimits } from '../../data/roles.models';
import { RolesService } from '../../data/roles.service';

// Fields in the order they appear, so an invalid submit can focus the first invalid one.
const fieldIds = {
  name: 'role-name',
  description: 'role-description'
} as const;

// Validators.required accepts spaces, but the service trims the name.
function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

/** Creates a role, or edits the one passed to `edit()`. Open it with `openRoleDialog()`. */
@Component({
  selector: 'app-role-dialog',
  imports: [FormField, ReactiveFormsModule, TranslocoPipe],
  templateUrl: './role-dialog.html'
})
export class RoleDialog {
  private readonly modal = inject(NgbActiveModal);
  private readonly roles = inject(RolesService);
  private readonly dialogs = inject(ConfirmDialog);

  protected readonly ids = fieldIds;
  protected readonly editing = signal(false);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);
  private role: Role | undefined;

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, notBlank, Validators.maxLength(roleLimits.name)]
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(roleLimits.description)]
    })
  });

  edit(role: Role): void {
    this.role = role;
    this.editing.set(true);
    this.form.reset({ name: role.name, description: role.description });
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
      const saved = this.role
        ? await this.roles.update(this.role.id, changes)
        : await this.roles.create(changes);
      this.modal.close(saved);
    } catch (error) {
      this.saving.set(false);
      // Enabling runs the validators again, so the server's error is set after it.
      this.form.enable();
      if (error instanceof DuplicateNameError) {
        this.form.controls.name.setErrors({ nameTaken: true });
        this.form.controls.name.markAsTouched();
        this.focus(fieldIds.name);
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

/**
 * Opens the dialog to create a role, or to edit `role`. Resolves with the saved role, or null when
 * closed. Pass the page's injector: NgbModal would otherwise use the root one, without Transloco or
 * RolesService.
 */
export async function openRoleDialog(
  modal: NgbModal,
  injector: Injector,
  role?: Role
): Promise<Role | null> {
  if (modal.hasOpenModals()) {
    return null;
  }
  const ref = modal.open(RoleDialog, {
    centered: true,
    backdrop: 'static',
    ariaLabelledBy: 'role-dialog-title',
    injector,
    beforeDismiss: () => (ref.componentInstance as RoleDialog).canClose()
  });
  if (role) {
    (ref.componentInstance as RoleDialog).edit(role);
  }
  return ref.result.then(
    (saved: Role) => saved,
    () => null
  );
}
