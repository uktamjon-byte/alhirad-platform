import { LanguageCode } from '../../../../core/i18n/languages';
import { formatNumber, pluralKey } from '../../../../core/i18n/intl-format';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { TeachersService } from './teachers.service';

/**
 * Deletes a teacher after asking, as the dialog's action, so the dialog shows the busy state and any
 * error. Used by the list and the profile. Resolves `true` once deleted.
 *
 * A teacher who leads groups can't be deleted, because every group needs exactly one teacher (D2).
 * Then an alert says so and nothing changes. The service refuses it too, as a backend would.
 *
 * Deleting needs a permission (12-teachers.md); the mock user has it.
 */
export async function confirmTeacherDelete(
  dialogs: ConfirmDialog,
  teachers: TeachersService,
  teacher: { id: string; name: string; groupCount: number },
  language: LanguageCode
): Promise<boolean> {
  if (teacher.groupCount > 0) {
    await dialogs.alert({
      title: 'teachers.delete.blockedTitle',
      message: pluralKey(teacher.groupCount, language, {
        one: 'teachers.delete.blockedMessageOne',
        few: 'teachers.delete.blockedMessageFew',
        many: 'teachers.delete.blockedMessageMany',
        other: 'teachers.delete.blockedMessageOther'
      }),
      params: { name: teacher.name, count: formatNumber(teacher.groupCount, language) }
    });
    return false;
  }
  return dialogs.confirm({
    title: 'teachers.delete.title',
    message: 'teachers.delete.message',
    params: { name: teacher.name },
    confirmLabel: 'teachers.actions.delete',
    tone: 'danger',
    action: () => teachers.remove(teacher.id)
  });
}
