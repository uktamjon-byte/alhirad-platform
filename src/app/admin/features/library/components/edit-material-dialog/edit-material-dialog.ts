import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { FormField } from '../../../../../shared/ui/form-field/form-field';
import { categories } from '../../data/library-options';
import { CategoryId, Material } from '../../data/library.models';
import { LibraryService } from '../../data/library.service';

const maxTitleLength = 200;

/**
 * Edits a material's title and category. The page passes `canClose()` to NgbModal as
 * `beforeDismiss`, and the dialog resolves with the updated material.
 */
@Component({
  selector: 'app-edit-material-dialog',
  imports: [FormField, ReactiveFormsModule, TranslocoPipe],
  templateUrl: './edit-material-dialog.html'
})
export class EditMaterialDialog {
  private readonly modal = inject(NgbActiveModal);
  private readonly library = inject(LibraryService);
  private readonly dialogs = inject(ConfirmDialog);

  protected readonly categories = categories;
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);
  private material: Material | undefined;

  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(maxTitleLength)]
    }),
    category: new FormControl<CategoryId>('other', { nonNullable: true })
  });

  edit(material: Material): void {
    this.material = material;
    this.form.reset({ title: material.title, category: material.category });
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
      document.getElementById('edit-material-title')?.focus();
      return;
    }
    if (!this.material) {
      return;
    }
    this.saving.set(true);
    this.failed.set(false);
    this.form.disable();
    try {
      const updated = await this.library.update(this.material.id, this.form.getRawValue());
      this.modal.close(updated);
    } catch {
      this.failed.set(true);
      this.saving.set(false);
      this.form.enable();
    }
  }
}
