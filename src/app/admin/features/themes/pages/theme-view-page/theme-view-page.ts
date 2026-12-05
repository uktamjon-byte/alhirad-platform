import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { formatDate, formatDateTime } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { ConfirmDialog } from '../../../../../shared/ui/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Toasts } from '../../../../../shared/ui/toasts/toasts';
import { AdminPageHeader } from '../../../../admin-page-header/admin-page-header';
import { ThemeStatusBadge } from '../../components/theme-status-badge/theme-status-badge';
import { confirmThemeDelete } from '../../data/confirm-theme-delete';
import { Theme, ThemeNotFoundError, categoryLabels } from '../../data/themes.models';
import { ThemesService } from '../../data/themes.service';

type LoadState = 'loading' | 'ready' | 'notFound' | 'failed';

/**
 * A theme's full text at `themes/:id`, read-only, for reviewers. Approve and Reject come here in
 * slice 3 (07-themes.md).
 */
@Component({
  selector: 'app-theme-view-page',
  imports: [AdminPageHeader, EmptyState, RouterLink, ThemeStatusBadge, TranslocoPipe],
  templateUrl: './theme-view-page.html',
  styleUrl: './theme-view-page.scss',
  host: { class: 'd-block' }
})
export class ThemeViewPage {
  private readonly themes = inject(ThemesService);
  private readonly preferences = inject(Preferences);
  private readonly router = inject(Router);
  private readonly dialogs = inject(ConfirmDialog);
  private readonly toasts = inject(Toasts);

  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  protected readonly categoryLabels = categoryLabels;
  protected readonly loadState = signal<LoadState>('loading');
  protected readonly theme = signal<Theme | null>(null);

  protected readonly date = computed(() => {
    const theme = this.theme();
    return theme ? formatDate(theme.updatedAt, this.preferences.language()) : '';
  });
  protected readonly dateTime = computed(() => {
    const theme = this.theme();
    return theme ? formatDateTime(theme.updatedAt, this.preferences.language()) : '';
  });

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loadState.set('loading');
    try {
      this.theme.set(await this.themes.get(this.id));
      this.loadState.set('ready');
    } catch (error) {
      this.loadState.set(error instanceof ThemeNotFoundError ? 'notFound' : 'failed');
    }
  }

  protected async delete(theme: Theme): Promise<void> {
    if (await confirmThemeDelete(this.dialogs, this.themes, theme)) {
      await this.router.navigate(['/themes']);
      this.toasts.success('themes.delete.success', { name: theme.title });
    }
  }
}
