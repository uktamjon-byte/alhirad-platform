import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { map, startWith } from 'rxjs';

import { formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { FormField } from '../../../../../shared/ui/form-field/form-field';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { ThemeStatusBadge } from '../../components/theme-status-badge/theme-status-badge';
import {
  Theme,
  ThemeCategory,
  ThemeChanges,
  ThemeNotFoundError,
  categoryLabels,
  themeCategories,
  themeLimits
} from '../../data/themes.models';
import { ThemesService } from '../../data/themes.service';
import { UnsavedChanges } from '../../../../../shared/guards/unsaved-changes.guard';

// Fields in the order they appear, so an invalid submit can focus the first invalid one.
const fieldIds = {
  title: 'theme-title',
  category: 'theme-category',
  description: 'theme-description',
  explanation: 'theme-explanation'
} as const;

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/**
 * Creates a theme at `themes/new`, or edits one at `themes/:id/edit`. A full page rather than a
 * modal (01-design-system.md, B10): long text, and AI generation in slice 2.
 */
@Component({
  selector: 'app-theme-form-page',
  imports: [
    AdminPageHeader,
    EmptyState,
    FormField,
    ReactiveFormsModule,
    RouterLink,
    ThemeStatusBadge,
    TranslocoPipe
  ],
  templateUrl: './theme-form-page.html',
  host: { class: 'd-block' }
})
export class ThemeFormPage implements UnsavedChanges {
  private readonly themes = inject(ThemesService);
  private readonly preferences = inject(Preferences);
  private readonly router = inject(Router);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);

  /**
   * Follows the URL. The router reuses this component when only the id changes, so a snapshot
   * would keep editing the previous theme. `new` and `:id/edit` are separate routes, so `editing`
   * never changes.
   */
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id'))),
    { requireSync: true }
  );
  private requestId = 0;

  protected readonly ids = fieldIds;
  protected readonly limits = themeLimits;
  protected readonly categories = themeCategories;
  protected readonly categoryLabels = categoryLabels;
  protected readonly editing = this.id() !== null;
  protected readonly loadState = signal<LoadState>(this.editing ? 'loading' : 'ready');
  protected readonly theme = signal<Theme | null>(null);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);
  private saved = false;

  /** Where Cancel goes: the theme's page when editing, the list when creating. */
  protected readonly backLink = computed(() => {
    const id = this.id();
    return id ? ['/themes', id] : ['/themes'];
  });

  protected readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(themeLimits.title)]
    }),
    // Empty until chosen, so a new theme never gets a category by accident.
    category: new FormControl<ThemeCategory | ''>('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(themeLimits.description)]
    }),
    explanation: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(themeLimits.explanation)]
    })
  });

  private readonly description = toSignal(
    this.form.controls.description.valueChanges.pipe(startWith(this.form.controls.description.value)),
    { requireSync: true }
  );
  private readonly explanation = toSignal(
    this.form.controls.explanation.valueChanges.pipe(startWith(this.form.controls.explanation.value)),
    { requireSync: true }
  );

  // "120 / 1,000", with numbers in the interface language.
  protected readonly descriptionCount = computed(() =>
    this.count(this.description().length, themeLimits.description)
  );
  protected readonly explanationCount = computed(() =>
    this.count(this.explanation().length, themeLimits.explanation)
  );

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

  protected async load(id = this.id()): Promise<void> {
    if (!id) {
      return;
    }
    const request = ++this.requestId;
    this.loadState.set('loading');
    this.theme.set(null);
    try {
      const theme = await this.themes.get(id);
      // A reply for an id the page has since left is dropped.
      if (request !== this.requestId) {
        return;
      }
      this.theme.set(theme);
      this.form.reset({
        title: theme.title,
        category: theme.category,
        description: theme.description,
        explanation: theme.explanation
      });
      this.loadState.set('ready');
    } catch (error) {
      if (request === this.requestId) {
        this.loadState.set(error instanceof ThemeNotFoundError ? 'notFound' : 'failed');
      }
    }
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
    // Valid, so the category has been chosen.
    const changes = this.form.getRawValue() as ThemeChanges;
    const id = this.id();
    try {
      const saved = id ? await this.themes.update(id, changes) : await this.themes.create(changes);
      this.saved = true;
      await this.router.navigate(['/themes', saved.id]);
      this.toasts.success(this.editing ? 'themes.edit.success' : 'themes.create.success', {
        name: saved.title
      });
    } catch {
      this.saving.set(false);
      this.form.enable();
      this.failed.set(true);
    }
  }

  private count(length: number, max: number): { count: string; max: string } {
    const language = this.preferences.language();
    return { count: formatNumber(length, language), max: formatNumber(max, language) };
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
