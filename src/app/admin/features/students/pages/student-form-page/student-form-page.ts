import {
  Component,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { map, startWith } from 'rxjs';

import { formatNumber, pluralKey } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { UnsavedChanges } from '../../../../../shared/guards/unsaved-changes.guard';
import { avatarTone, initials } from '../../../../../shared/ui/avatar/avatar';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { FormField } from '../../../../../shared/ui/form-field/form-field';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { GroupPicker } from '../../components/group-picker/group-picker';
import {
  DuplicateStudentEmailError,
  StudentGroup,
  StudentNotFoundError,
  byGroupName,
  studentLimits
} from '../../data/students.models';
import { StudentsService } from '../../data/students.service';

// Fields in the order they appear, so an invalid submit can focus the first invalid one.
const fieldIds = {
  name: 'student-name',
  email: 'student-email'
} as const;

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/**
 * Adds a student at `users/students/new`, or edits one at `users/students/:id/edit`, groups
 * included. A full page rather than a modal, because the form holds its own list (B10). Groups can
 * be changed here and in the group form (D4), and are saved with the student.
 */
@Component({
  selector: 'app-student-form-page',
  imports: [AdminPageHeader, EmptyState, FormField, ReactiveFormsModule, RouterLink, TranslocoPipe],
  templateUrl: './student-form-page.html',
  styleUrl: './student-form-page.scss',
  host: { class: 'd-block' }
})
export class StudentFormPage implements UnsavedChanges {
  private readonly students = inject(StudentsService);
  private readonly preferences = inject(Preferences);
  private readonly router = inject(Router);
  private readonly modal = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);

  /**
   * Follows the URL. The router reuses this component when only the id changes, so a snapshot
   * would keep editing the previous student. `new` and `:id/edit` are separate routes, so
   * `editing` never changes.
   */
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id'))),
    { requireSync: true }
  );
  private requestId = 0;

  protected readonly ids = fieldIds;
  protected readonly initials = initials;
  protected readonly avatarTone = avatarTone;
  protected readonly editing = this.id() !== null;
  protected readonly loadState = signal<LoadState>(this.editing ? 'loading' : 'ready');
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);
  private saved = false;

  /** Where Cancel goes: the profile when editing, the list when adding. */
  protected readonly backLink = computed(() => {
    const id = this.id();
    return id ? ['/users/students', id] : ['/users/students'];
  });

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(studentLimits.name)]
    }),
    // Optional; unique when given, which the service checks.
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.email, Validators.maxLength(studentLimits.email)]
    }),
    // The groups, so the form's dirty state covers adding and removing them.
    groups: new FormControl<readonly StudentGroup[]>([], { nonNullable: true })
  });

  protected readonly groups = toSignal(
    this.form.controls.groups.valueChanges.pipe(startWith(this.form.controls.groups.value)),
    { requireSync: true }
  );

  // "3 groups", with the plural form of the interface language.
  protected readonly groupCount = computed(() => {
    const count = this.groups().length;
    const language = this.preferences.language();
    const key = pluralKey(count, language, {
      one: 'students.view.groupCountOne',
      few: 'students.view.groupCountFew',
      many: 'students.view.groupCountMany',
      other: 'students.view.groupCountOther'
    });
    return { key, count: formatNumber(count, language) };
  });

  constructor() {
    effect(() => {
      const id = this.id();
      if (id) {
        untracked(() => {
          this.saved = false;
          this.failed.set(false);
          void this.load(id);
        });
      }
    });
  }

  canLeave(): boolean | Promise<boolean> {
    if (this.saved) {
      return true;
    }
    if (this.saving()) {
      return false;
    }
    return !this.form.dirty || this.dialogs.confirmDiscard();
  }

  /** The student, when editing; a failure shows the error state. */
  protected async load(id = this.id()): Promise<void> {
    if (!id) {
      return;
    }
    const request = ++this.requestId;
    this.loadState.set('loading');
    try {
      const student = await this.students.get(id);
      // A reply for an id the page has since left is dropped.
      if (request !== this.requestId) {
        return;
      }
      this.form.reset({ name: student.name, email: student.email ?? '', groups: [...student.groups] });
      this.loadState.set('ready');
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof StudentNotFoundError ? 'notFound' : 'failed');
      }
    }
  }

  protected openPicker(): void {
    if (this.modal.hasOpenModals()) {
      return;
    }
    const ref = this.modal.open(GroupPicker, {
      centered: true,
      scrollable: true,
      backdrop: 'static',
      ariaLabelledBy: 'group-picker-title',
      // NgbModal would otherwise use the root injector, without Transloco or StudentsService.
      injector: this.injector,
      beforeDismiss: () => (ref.componentInstance as GroupPicker).canClose()
    });
    (ref.componentInstance as GroupPicker).exclude(this.groups());
    ref.result.then(
      (added: StudentGroup[]) => this.setGroups([...this.groups(), ...added].sort(byGroupName)),
      () => undefined
    );
  }

  /** Takes effect on Save, so it asks nothing. Focus moves to the next row, or to Add to groups. */
  protected remove(group: StudentGroup, index: number): void {
    this.setGroups(this.groups().filter((candidate) => candidate.id !== group.id));
    afterNextRender(
      () => {
        const buttons = document.querySelectorAll<HTMLElement>('.student-group-remove');
        (buttons[Math.min(index, buttons.length - 1)] ?? document.getElementById('student-add-groups'))?.focus();
      },
      { injector: this.injector }
    );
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
    const { groups, ...fields } = this.form.getRawValue();
    const changes = { ...fields, groupIds: groups.map((group) => group.id) };
    const id = this.id();
    try {
      const saved = id ? await this.students.update(id, changes) : await this.students.create(changes);
      this.saved = true;
      await this.router.navigate(['/users/students', saved.id]);
      this.toasts.success(this.editing ? 'students.edit.success' : 'students.create.success', {
        name: saved.name
      });
    } catch (error) {
      this.saving.set(false);
      // Enabling runs the validators again, so the server's error is set after it.
      this.form.enable();
      if (error instanceof DuplicateStudentEmailError) {
        this.form.controls.email.setErrors({ emailTaken: true });
        this.form.controls.email.markAsTouched();
        document.getElementById(fieldIds.email)?.focus();
      } else {
        this.failed.set(true);
      }
    }
  }

  private setGroups(groups: readonly StudentGroup[]): void {
    this.form.controls.groups.setValue(groups);
    this.form.controls.groups.markAsDirty();
  }

  private focusFirstInvalid(): void {
    const first = (Object.keys(fieldIds) as (keyof typeof fieldIds)[]).find(
      (name) => this.form.controls[name].invalid
    );
    if (first) {
      document.getElementById(fieldIds[first])?.focus();
    }
  }
}
