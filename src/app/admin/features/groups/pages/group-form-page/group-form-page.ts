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
import { avatarTone, initials } from '../../../../../shared/ui/avatar/avatar';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { StudentPicker } from '../../components/student-picker/student-picker';
import {
  DuplicateGroupNameError,
  GroupNotFoundError,
  GroupOptions,
  PersonRef,
  byName,
  groupLimits
} from '../../data/groups.models';
import { GroupsService } from '../../data/groups.service';

// Fields in the order they appear, so an invalid submit can focus the first invalid one.
const fieldIds = {
  name: 'group-name',
  levelId: 'group-level',
  teacherId: 'group-teacher',
  description: 'group-description'
} as const;

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/**
 * Creates a group at `groups/new`, or edits one at `groups/:id/edit`, members included. A full page
 * rather than a modal, because the form holds its own list (01-design-system.md, B10). Membership
 * is changed here and in the student form (D4), and saved with the group (09-groups.md).
 */
@Component({
  selector: 'app-group-form-page',
  imports: [AdminPageHeader, EmptyState, FormField, ReactiveFormsModule, RouterLink, TranslocoPipe],
  templateUrl: './group-form-page.html',
  host: { class: 'd-block' }
})
export class GroupFormPage implements UnsavedChanges {
  private readonly groups = inject(GroupsService);
  private readonly preferences = inject(Preferences);
  private readonly router = inject(Router);
  private readonly modal = inject(NgbModal);
  private readonly injector = inject(Injector);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);

  /**
   * Follows the URL. The router reuses this component when only the id changes, so a snapshot
   * would keep editing the previous group. `new` and `:id/edit` are separate routes, so `editing`
   * never changes.
   */
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id'))),
    { requireSync: true }
  );
  private requestId = 0;

  protected readonly ids = fieldIds;
  protected readonly limits = groupLimits;
  protected readonly initials = initials;
  protected readonly avatarTone = avatarTone;
  protected readonly editing = this.id() !== null;
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly options = signal<GroupOptions | null>(null);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);
  private saved = false;

  /** Where Cancel goes: the group's page when editing, the list when creating. */
  protected readonly backLink = computed(() => {
    const id = this.id();
    return id ? ['/groups', id] : ['/groups'];
  });

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(groupLimits.name)]
    }),
    // Empty until chosen, so a group never gets a level or teacher by accident.
    levelId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    teacherId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(groupLimits.description)]
    }),
    // The members, so the form's dirty state covers adding and removing them.
    students: new FormControl<readonly PersonRef[]>([], { nonNullable: true })
  });

  protected readonly students = toSignal(
    this.form.controls.students.valueChanges.pipe(startWith(this.form.controls.students.value)),
    { requireSync: true }
  );

  // "12 students", with the plural form of the interface language.
  protected readonly studentCount = computed(() => {
    const count = this.students().length;
    const language = this.preferences.language();
    const key = pluralKey(count, language, {
      one: 'groups.view.studentCountOne',
      few: 'groups.view.studentCountFew',
      many: 'groups.view.studentCountMany',
      other: 'groups.view.studentCountOther'
    });
    return { key, count: formatNumber(count, language) };
  });

  constructor() {
    // Runs once for a new group, and again whenever the edited group's id changes.
    effect(() => {
      const id = this.id();
      untracked(() => {
        this.saved = false;
        this.failed.set(false);
        void this.load(id);
      });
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

  /** The level and teacher options, and the group when editing; any failure shows the error state. */
  protected async load(id = this.id()): Promise<void> {
    const request = ++this.requestId;
    this.loadState.set('loading');
    try {
      const [options, group] = await Promise.all([
        this.groups.options(),
        id ? this.groups.get(id) : Promise.resolve(null)
      ]);
      // A reply for an id the page has since left is dropped.
      if (request !== this.requestId) {
        return;
      }
      this.options.set(options);
      if (group) {
        this.form.reset({
          name: group.name,
          levelId: group.level.id,
          teacherId: group.teacher.id,
          description: group.description,
          students: [...group.students].sort(byName)
        });
      }
      this.loadState.set('ready');
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof GroupNotFoundError ? 'notFound' : 'failed');
      }
    }
  }

  protected openPicker(): void {
    if (this.modal.hasOpenModals()) {
      return;
    }
    const ref = this.modal.open(StudentPicker, {
      centered: true,
      scrollable: true,
      backdrop: 'static',
      ariaLabelledBy: 'student-picker-title',
      // NgbModal would otherwise use the root injector, without Transloco or GroupsService.
      injector: this.injector,
      beforeDismiss: () => (ref.componentInstance as StudentPicker).canClose()
    });
    (ref.componentInstance as StudentPicker).exclude(this.students());
    ref.result.then(
      (added: PersonRef[]) => this.setStudents([...this.students(), ...added].sort(byName)),
      () => undefined
    );
  }

  /** Takes effect on Save, so it asks nothing. Focus moves to the next row, or to Add students. */
  protected remove(student: PersonRef, index: number): void {
    this.setStudents(this.students().filter((candidate) => candidate.id !== student.id));
    afterNextRender(
      () => {
        const buttons = document.querySelectorAll<HTMLElement>('.group-member-remove');
        (buttons[Math.min(index, buttons.length - 1)] ?? document.getElementById('group-add-students'))?.focus();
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
    const { students, ...fields } = this.form.getRawValue();
    const changes = { ...fields, studentIds: students.map((student) => student.id) };
    const id = this.id();
    try {
      const saved = id ? await this.groups.update(id, changes) : await this.groups.create(changes);
      this.saved = true;
      await this.router.navigate(['/groups', saved.id]);
      this.toasts.success(this.editing ? 'groups.edit.success' : 'groups.create.success', { name: saved.name });
    } catch (error) {
      this.saving.set(false);
      // Enabling runs the validators again, so the server's error is set after it.
      this.form.enable();
      if (error instanceof DuplicateGroupNameError) {
        this.form.controls.name.setErrors({ nameTaken: true });
        this.form.controls.name.markAsTouched();
        document.getElementById(fieldIds.name)?.focus();
      } else {
        this.failed.set(true);
      }
    }
  }

  private setStudents(students: readonly PersonRef[]): void {
    this.form.controls.students.setValue(students);
    this.form.controls.students.markAsDirty();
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
