import { LanguageCode } from '../../../../core/i18n/languages';
import { formatNumber, pluralKey } from '../../../../core/i18n/intl-format';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { GroupsService } from './groups.service';

/**
 * Asks before deleting a group and deletes it as the dialog's action, so the dialog shows the busy
 * state and any error. Used by the list and the group's page. Resolves `true` once deleted. The
 * message says the members stay, since only the memberships go.
 *
 * Deleting needs a permission (09-groups.md); the mock user has it.
 */
export function confirmGroupDelete(
  dialogs: ConfirmDialog,
  groups: GroupsService,
  group: { id: string; name: string; studentCount: number },
  language: LanguageCode
): Promise<boolean> {
  const message =
    group.studentCount === 0
      ? 'groups.delete.message'
      : pluralKey(group.studentCount, language, {
          one: 'groups.delete.messageWithStudentsOne',
          few: 'groups.delete.messageWithStudentsFew',
          many: 'groups.delete.messageWithStudentsMany',
          other: 'groups.delete.messageWithStudentsOther'
        });
  return dialogs.confirm({
    title: 'groups.delete.title',
    message,
    params: { name: group.name, count: formatNumber(group.studentCount, language) },
    confirmLabel: 'groups.actions.delete',
    tone: 'danger',
    action: () => groups.remove(group.id)
  });
}
