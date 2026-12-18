import { formatNumber, pluralKey } from '../../../../core/i18n/intl-format';
import { LanguageCode } from '../../../../core/i18n/languages';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { Translate, targetName } from '../../../access/permission-targets';
import { PermissionDetails, PermissionInUseError } from '../../../access/permissions.models';
import { PermissionsService } from '../../../access/permissions.service';

/** `outdated` means roles got the permission since the page loaded, so it should load again. */
export type PermissionDeleteResult = 'deleted' | 'kept' | 'outdated';

/**
 * Deletes a custom permission after asking, as the dialog's action, so the dialog shows the busy
 * state and any error. Used by the list and the details page.
 *
 * A permission that roles have can't be deleted (D7). Then an alert says so and nothing changes. The
 * service refuses it too, because the roles on the page can be out of date.
 */
export async function confirmPermissionDelete(
  dialogs: ConfirmDialog,
  permissions: PermissionsService,
  { permission, roles }: PermissionDetails,
  language: LanguageCode,
  translate: Translate
): Promise<PermissionDeleteResult> {
  if (roles.length > 0) {
    await alertInUse(dialogs, permission.name, roles.length, language);
    return 'kept';
  }
  let rolesNow = 0;
  const confirmed = await dialogs.confirm({
    title: 'permissions.delete.title',
    message: permission.menuEntry ? 'permissions.delete.messageWithLink' : 'permissions.delete.message',
    params: { name: permission.name, target: targetName(permission.target, translate) },
    confirmLabel: 'permissions.actions.delete',
    tone: 'danger',
    action: async () => {
      try {
        await permissions.remove(permission.id);
      } catch (error) {
        if (!(error instanceof PermissionInUseError)) {
          throw error;
        }
        rolesNow = error.roleCount;
      }
    }
  });
  if (rolesNow > 0) {
    await alertInUse(dialogs, permission.name, rolesNow, language);
    return 'outdated';
  }
  return confirmed ? 'deleted' : 'kept';
}

function alertInUse(
  dialogs: ConfirmDialog,
  name: string,
  roleCount: number,
  language: LanguageCode
): Promise<void> {
  return dialogs.alert({
    title: 'permissions.delete.blockedTitle',
    message: pluralKey(roleCount, language, {
      one: 'permissions.delete.blockedMessageOne',
      few: 'permissions.delete.blockedMessageFew',
      many: 'permissions.delete.blockedMessageMany',
      other: 'permissions.delete.blockedMessageOther'
    }),
    params: { name, count: formatNumber(roleCount, language) }
  });
}
