import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { map } from 'rxjs';

import { UnsavedChanges } from '../../../../../shared/guards/unsaved-changes.guard';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { FormField } from '../../../../../shared/ui/form-field/form-field';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import {
  PermissionTarget,
  TargetAction,
  Translate,
  actionLabels,
  permissionModules,
  targetName
} from '../../../../access/permission-targets';
import {
  MenuEntry,
  MenuEntryTakenError,
  Permission,
  PermissionNotFoundError,
  TargetTakenError,
  permissionLimits
} from '../../../../access/permissions.models';
import { PermissionsService } from '../../../../access/permissions.service';
import { navPages, navigation } from '../../../../admin-navigation';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { Role, roleName } from '../../../roles/data/roles.models';

// Fields in the order they appear, so an invalid submit can focus the first invalid one.
const fieldIds = {
  module: 'permission-module',
  action: 'permission-action',
  labelEn: 'permission-label-en',
  labelRu: 'permission-label-ru',
  labelTg: 'permission-label-tg',
  labelUz: 'permission-label-uz',
  parent: 'permission-parent',
  name: 'permission-name',
  description: 'permission-description'
} as const;

// Classes in full, so the icon checker sees them.
const linkIcons = [
  { icon: 'ti-list', label: 'permissions.icons.list' },
  { icon: 'ti-user', label: 'permissions.icons.person' },
  { icon: 'ti-book', label: 'permissions.icons.book' },
  { icon: 'ti-star', label: 'permissions.icons.star' },
  { icon: 'ti-layout-grid', label: 'permissions.icons.grid' },
  { icon: 'ti-inbox', label: 'permissions.icons.inbox' },
  { icon: 'ti-info-circle', label: 'permissions.icons.info' }
] as const;

interface MenuParent {
  id: string;
  section: string;
  group?: string;
}

/** Where a link can go: each section, and each group under its section. */
const menuParents: readonly MenuParent[] = navigation.flatMap(({ id, label, items }) => {
  const section = label ?? 'permissions.form.menuTop';
  return [
    { id, section },
    ...items.flatMap((item) => (item.children ? [{ id: item.id, section, group: item.label }] : []))
  ];
});
const groupIds = new Set(menuParents.filter(({ group }) => group).map(({ id }) => id));

type LoadState = 'loading' | 'ready' | 'nothingFree' | 'system' | 'notFound' | 'failed';

// Validators.required accepts spaces, but the service trims text.
function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

function textControl(maxLength: number, required = false): FormControl<string> {
  return new FormControl('', {
    nonNullable: true,
    validators: [
      Validators.maxLength(maxLength),
      ...(required ? [Validators.required, notBlank] : [])
    ]
  });
}

/**
 * Creates a permission at `permissions/new`, or edits one at `permissions/:id/edit`. What it
 * controls is chosen once and never changes; roles are chosen here only when creating
 * (15-permissions.md).
 */
@Component({
  selector: 'app-permission-form-page',
  imports: [AdminPageHeader, EmptyState, FormField, ReactiveFormsModule, RouterLink, TranslocoPipe],
  templateUrl: './permission-form-page.html',
  host: { class: 'd-block' }
})
export class PermissionFormPage implements UnsavedChanges {
  private readonly permissions = inject(PermissionsService);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);

  private readonly translate: Translate = (key, params) => this.transloco.translate(key, params);

  /**
   * Follows the URL. The router reuses this component when only the id changes. `new` and
   * `:id/edit` are separate routes, so `editing` never changes.
   */
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id'))),
    { requireSync: true }
  );
  private requestId = 0;

  protected readonly ids = fieldIds;
  protected readonly icons = linkIcons;
  protected readonly parents = menuParents;
  protected readonly actionLabels = actionLabels;
  protected readonly editing = this.id() !== null;
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);
  private readonly freeTargets = signal<readonly PermissionTarget[]>([]);
  private readonly roles = signal<readonly Role[]>([]);
  private readonly permission = signal<Permission | null>(null);
  private saved = false;

  /** Where Cancel goes: the permission's page when editing, the list when creating. */
  protected readonly backLink = computed(() => {
    const id = this.id();
    return id ? ['/permissions', id] : ['/permissions'];
  });

  protected readonly form = new FormGroup({
    kind: new FormControl<'page' | 'action'>('page', { nonNullable: true }),
    module: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    action: new FormControl<TargetAction | ''>('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    addLink: new FormControl(false, { nonNullable: true }),
    labelEn: textControl(permissionLimits.menuLabel, true),
    labelRu: textControl(permissionLimits.menuLabel),
    labelTg: textControl(permissionLimits.menuLabel),
    labelUz: textControl(permissionLimits.menuLabel),
    parent: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    icon: new FormControl<string>(linkIcons[0].icon, { nonNullable: true }),
    name: textControl(permissionLimits.name, true),
    description: textControl(permissionLimits.description),
    roleIds: new FormControl<readonly string[]>([], { nonNullable: true })
  });

  // Set by sync() after every change, so it always holds the corrected choices.
  protected readonly value = signal(this.form.getRawValue());

  /** The modules and actions that still have something free to control. */
  protected readonly modules = computed(() => {
    const free = this.freeFor(this.value().kind);
    return permissionModules.filter(({ id }) => free.some(({ module }) => module.id === id));
  });
  protected readonly actions = computed(() =>
    this.freeFor('action')
      .filter(({ module }) => module.id === this.value().module)
      .map(({ action }) => action)
  );
  protected readonly hasFree = computed(() => ({
    page: this.freeFor('page').length > 0,
    action: this.freeFor('action').length > 0
  }));

  protected readonly target = computed(() => this.permission()?.target ?? this.chosenTarget());
  /** The page is in the built-in menu, so the permission controls that link and can't add one. */
  protected readonly builtInLink = computed(() => {
    const route = this.target()?.module.route;
    return navPages.some((page) => page.route === route);
  });
  protected readonly inGroup = computed(() => groupIds.has(this.value().parent));

  // Re-runs the names once a language's text has loaded.
  private readonly translations = toSignal(this.transloco.selectTranslation());

  protected readonly targetText = computed(() => {
    this.translations();
    const target = this.target();
    return target ? targetName(target, this.translate) : '';
  });

  protected readonly roleChoices = computed(() => {
    this.translations();
    const target = this.target();
    const chosen = this.value().roleIds;
    return this.roles().map((role) => ({
      id: role.id,
      name: roleName(role, this.translate),
      locked: target !== null && !this.permissions.canGive(role, target),
      checked: chosen.includes(role.id)
    }));
  });

  constructor() {
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.sync());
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

  protected async load(id = this.id()): Promise<void> {
    const request = ++this.requestId;
    this.loadState.set('loading');
    try {
      if (id) {
        const { permission } = await this.permissions.get(id);
        // A reply for an id the page has since left is dropped.
        if (request !== this.requestId) {
          return;
        }
        this.permission.set(permission);
        const { menuEntry } = permission;
        // A missing value resets its field to the default.
        this.form.reset({
          addLink: menuEntry !== null,
          labelEn: menuEntry?.labels.en,
          labelRu: menuEntry?.labels.ru,
          labelTg: menuEntry?.labels.tg,
          labelUz: menuEntry?.labels['uz-Cyrl'],
          parent: menuEntry?.parent,
          icon: menuEntry?.icon ?? undefined,
          name: permission.name,
          description: permission.description
        });
        this.loadState.set(permission.system ? 'system' : 'ready');
      } else {
        const { targets, roles } = await this.permissions.options();
        if (request !== this.requestId) {
          return;
        }
        this.freeTargets.set(targets);
        this.roles.set(roles);
        this.form.reset({ kind: this.hasFree().page ? 'page' : 'action' });
        this.loadState.set(targets.length > 0 ? 'ready' : 'nothingFree');
      }
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof PermissionNotFoundError ? 'notFound' : 'failed');
      }
    }
  }

  protected toggleRole(id: string, checked: boolean): void {
    const { roleIds } = this.form.controls;
    roleIds.markAsDirty();
    roleIds.setValue(
      checked ? [...roleIds.value, id] : roleIds.value.filter((candidate) => candidate !== id)
    );
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalid();
      return;
    }
    const target = this.target();
    if (!target) {
      return;
    }
    const { name, description, roleIds } = this.form.getRawValue();
    const changes = { name, description, menuEntry: this.menuEntry(target) };
    const id = this.id();
    this.saving.set(true);
    this.failed.set(false);
    this.form.disable();
    try {
      const saved = id
        ? await this.permissions.update(id, changes)
        : await this.permissions.create({ ...changes, targetId: target.id, roleIds });
      this.saved = true;
      await this.router.navigate(['/permissions', saved.id]);
      this.toasts.success(
        this.editing ? 'permissions.edit.success' : 'permissions.create.success',
        { name: saved.name }
      );
    } catch (error) {
      this.saving.set(false);
      // Enabling runs the validators again, so the server's error is set after it.
      this.form.enable();
      if (error instanceof TargetTakenError) {
        this.showError(target.action === 'view' ? 'module' : 'action', 'targetTaken');
      } else if (error instanceof MenuEntryTakenError) {
        this.showError('labelEn', 'linkTaken');
      } else {
        this.failed.set(true);
      }
    }
  }

  private freeFor(kind: 'page' | 'action'): readonly PermissionTarget[] {
    return this.freeTargets().filter(({ action }) => (action === 'view') === (kind === 'page'));
  }

  private chosenTarget(): PermissionTarget | null {
    const { kind, module, action } = this.value();
    return (
      this.freeFor(kind).find(
        (target) => target.module.id === module && (kind === 'page' || target.action === action)
      ) ?? null
    );
  }

  private menuEntry(target: PermissionTarget): MenuEntry | null {
    const value = this.form.getRawValue();
    if (!this.form.controls.addLink.enabled || !value.addLink) {
      return null;
    }
    return {
      route: target.module.route,
      labels: {
        en: value.labelEn,
        ru: value.labelRu,
        tg: value.labelTg,
        'uz-Cyrl': value.labelUz
      },
      parent: value.parent,
      icon: groupIds.has(value.parent) ? null : value.icon
    };
  }

  /**
   * Keeps the fields consistent after any change: drops choices that are no longer offered, and
   * disables the fields that don't apply, so they don't block saving. Changes made here are silent.
   */
  private sync(): void {
    // Saving disables the whole form itself.
    if (this.saving()) {
      return;
    }
    const silent = { emitEvent: false };
    const controls = this.form.controls;
    const update = () => this.value.set(this.form.getRawValue());
    const enable = (control: AbstractControl, enabled: boolean) => {
      if (control.enabled !== enabled) {
        control[enabled ? 'enable' : 'disable'](silent);
      }
    };

    update();
    if (!this.editing) {
      if (!this.modules().some(({ id }) => id === controls.module.value)) {
        controls.module.setValue('', silent);
        update();
      }
      if (!this.actions().some((action) => action === controls.action.value)) {
        controls.action.setValue('', silent);
        update();
      }
    }
    enable(controls.kind, !this.editing);
    enable(controls.module, !this.editing);
    enable(controls.action, !this.editing && controls.kind.value === 'action');

    const target = this.target();
    if (!this.editing) {
      // The name follows the choice until the user writes one.
      if (!controls.name.dirty) {
        controls.name.setValue(target ? targetName(target, this.translate) : '', silent);
      }
      if (target) {
        const allowed = this.roles().filter((role) => this.permissions.canGive(role, target));
        controls.roleIds.setValue(
          controls.roleIds.value.filter((id) => allowed.some((role) => role.id === id)),
          silent
        );
      }
    }

    enable(controls.addLink, target?.action === 'view' && !this.builtInLink());
    const linkFields = controls.addLink.enabled && controls.addLink.value;
    const { labelEn, labelRu, labelTg, labelUz, parent, icon } = controls;
    for (const control of [labelEn, labelRu, labelTg, labelUz, parent, icon]) {
      enable(control, linkFields);
    }
    update();
  }

  private showError(field: keyof typeof fieldIds, error: string): void {
    const control = this.form.controls[field];
    control.setErrors({ [error]: true });
    control.markAsTouched();
    document.getElementById(fieldIds[field])?.focus();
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
