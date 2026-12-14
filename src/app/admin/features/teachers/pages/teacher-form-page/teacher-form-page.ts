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
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { FormField } from '../../../../../shared/ui/form-field/form-field';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { GroupPicker } from '../../components/group-picker/group-picker';
import {
  AssignableGroup,
  DuplicateTeacherEmailError,
  TeacherNotFoundError,
  byGroupName,
  teacherLimits
} from '../../data/teachers.models';
import { TeachersService } from '../../data/teachers.service';

// Fields in the order they appear, so an invalid submit can focus the first invalid one.
const fieldIds = {
  name: 'teacher-name',
  email: 'teacher-email'
} as const;

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/**
 * Adds a teacher at `users/teachers/new`, or edits one at `users/teachers/:id/edit`, with the groups
 * they lead. A full page rather than a modal, because the form holds its own list (B10).
 *
 * Assigning a group moves it from its current teacher, so Save asks first (D4). Groups the teacher
 * already leads can't be removed here: every group needs exactly one teacher (§B.6), so a group
 * changes teacher only in the group form or when another teacher is assigned it.
 */
@Component({
  selector: 'app-teacher-form-page',
  imports: [AdminPageHeader, EmptyState, FormField, ReactiveFormsModule, RouterLink, TranslocoPipe],
  templateUrl: './teacher-form-page.html',
  styleUrl: './teacher-form-page.scss',
  host: { class: 'd-block' }
})
export class TeacherFormPage implements UnsavedChanges {
  private readonly teachers = inject(TeachersService);
  private readonly preferences = inject(Preferences);
  private readonly router = inject(Router);
  private readonly modal = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);

  /**
   * Follows the URL. The router reuses this component when only the id changes, so a snapshot
   * would keep editing the previous teacher. `new` and `:id/edit` are separate routes, so
   * `editing` never changes.
   */
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id'))),
    { requireSync: true }
  );
  private requestId = 0;

  protected readonly ids = fieldIds;
  protected readonly editing = this.id() !== null;
  protected readonly loadState = signal<LoadState>(this.editing ? 'loading' : 'ready');
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);
  private saved = false;

  /** Where Cancel goes: the profile when editing, the list when adding. */
  protected readonly backLink = computed(() => {
    const id = this.id();
    return id ? ['/users/teachers', id] : ['/users/teachers'];
  });

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(teacherLimits.name)]
    }),
    // Required and unique (D1); the service checks uniqueness.
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(teacherLimits.email)]
    }),
    // The groups, so the form's dirty state covers assigning them.
    groups: new FormControl<readonly AssignableGroup[]>([], { nonNullable: true })
  });

  protected readonly groups = toSignal(
    this.form.controls.groups.valueChanges.pipe(startWith(this.form.controls.groups.value)),
    { requireSync: true }
  );

  /** Groups that move to this teacher on Save: every one whose teacher is someone else. */
  protected readonly moving = computed(() => this.groups().filter((group) => this.moves(group)));

  // "3 groups", with the plural form of the interface language.
  protected readonly groupCount = computed(() => {
    const count = this.groups().length;
    const language = this.preferences.language();
    const key = pluralKey(count, language, {
      one: 'teachers.view.groupCountOne',
      few: 'teachers.view.groupCountFew',
      many: 'teachers.view.groupCountMany',
      other: 'teachers.view.groupCountOther'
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

  /** True when Save would move the group from another teacher. */
  protected moves(group: AssignableGroup): boolean {
    return group.teacher.id !== this.id();
  }

  /** "14 students" on a group row. */
  protected studentCount(group: AssignableGroup): { key: string; count: string } {
    const language = this.preferences.language();
    const key = pluralKey(group.studentCount, language, {
      one: 'teachers.view.studentCountOne',
      few: 'teachers.view.studentCountFew',
      many: 'teachers.view.studentCountMany',
      other: 'teachers.view.studentCountOther'
    });
    return { key, count: formatNumber(group.studentCount, language) };
  }

  /** The teacher, when editing; a failure shows the error state. */
  protected async load(id = this.id()): Promise<void> {
    if (!id) {
      return;
    }
    const request = ++this.requestId;
    this.loadState.set('loading');
    try {
      const teacher = await this.teachers.get(id);
      // A reply for an id the page has since left is dropped.
      if (request !== this.requestId) {
        return;
      }
      const self = { id: teacher.id, name: teacher.name };
      this.form.reset({
        name: teacher.name,
        email: teacher.email,
        groups: teacher.groups.map((group) => ({ ...group, teacher: self }))
      });
      this.loadState.set('ready');
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof TeacherNotFoundError ? 'notFound' : 'failed');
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
      // NgbModal would otherwise use the root injector, without Transloco or TeachersService.
      injector: this.injector,
      beforeDismiss: () => (ref.componentInstance as GroupPicker).canClose()
    });
    (ref.componentInstance as GroupPicker).exclude(this.groups());
    ref.result.then(
      (added: AssignableGroup[]) => this.setGroups([...this.groups(), ...added].sort(byGroupName)),
      () => undefined
    );
  }

  /**
   * Drops a group assigned in this form; it never left its teacher, so nothing is asked. Focus
   * moves to the next remove button, or to Assign groups.
   */
  protected unassign(group: AssignableGroup): void {
    const index = this.moving().indexOf(group);
    this.setGroups(this.groups().filter((candidate) => candidate.id !== group.id));
    afterNextRender(
      () => {
        const buttons = document.querySelectorAll<HTMLElement>('.teacher-group-unassign');
        (buttons[Math.min(index, buttons.length - 1)] ?? document.getElementById('teacher-assign-groups'))?.focus();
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
    if (!(await this.confirmReassign())) {
      return;
    }
    this.saving.set(true);
    this.failed.set(false);
    this.form.disable();
    const { groups, ...fields } = this.form.getRawValue();
    const changes = { ...fields, groupIds: groups.map((group) => group.id) };
    const id = this.id();
    try {
      const saved = id ? await this.teachers.update(id, changes) : await this.teachers.create(changes);
      this.saved = true;
      await this.router.navigate(['/users/teachers', saved.id]);
      this.toasts.success(this.editing ? 'teachers.edit.success' : 'teachers.create.success', {
        name: saved.name
      });
    } catch (error) {
      this.saving.set(false);
      // Enabling runs the validators again, so the server's error is set after it.
      this.form.enable();
      if (error instanceof DuplicateTeacherEmailError) {
        this.form.controls.email.setErrors({ emailTaken: true });
        this.form.controls.email.markAsTouched();
        document.getElementById(fieldIds.email)?.focus();
      } else {
        this.failed.set(true);
      }
    }
  }

  /** "Reassign 2 groups?" when Save would move groups from other teachers (D4). */
  private confirmReassign(): Promise<boolean> {
    const count = this.moving().length;
    if (count === 0) {
      return Promise.resolve(true);
    }
    const language = this.preferences.language();
    return this.dialogs.confirm({
      title: pluralKey(count, language, {
        one: 'teachers.form.reassignTitleOne',
        few: 'teachers.form.reassignTitleFew',
        many: 'teachers.form.reassignTitleMany',
        other: 'teachers.form.reassignTitleOther'
      }),
      message: pluralKey(count, language, {
        one: 'teachers.form.reassignMessageOne',
        few: 'teachers.form.reassignMessageFew',
        many: 'teachers.form.reassignMessageMany',
        other: 'teachers.form.reassignMessageOther'
      }),
      params: { count: formatNumber(count, language), name: this.form.controls.name.value.trim() },
      confirmLabel: 'teachers.form.reassignConfirm'
    });
  }

  private setGroups(groups: readonly AssignableGroup[]): void {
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
