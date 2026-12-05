import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { Theme } from './themes.models';
import { ThemesService } from './themes.service';

/**
 * Asks before deleting a theme and deletes it as the dialog's action, so the dialog shows the busy
 * state and any error. Used by the list and the theme's page. Resolves `true` once deleted.
 *
 * Deleting needs a staff permission (07-themes.md); the mock user has it.
 */
export function confirmThemeDelete(
  dialogs: ConfirmDialog,
  themes: ThemesService,
  theme: Theme
): Promise<boolean> {
  return dialogs.confirm({
    title: 'themes.delete.title',
    message: 'themes.delete.message',
    params: { name: theme.title },
    confirmLabel: 'themes.actions.delete',
    tone: 'danger',
    action: () => themes.remove(theme.id)
  });
}
