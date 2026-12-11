import { LanguageCode } from '../../../../core/i18n/languages';
import { formatNumber, pluralKey } from '../../../../core/i18n/intl-format';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { StudentsService } from './students.service';

/**
 * Asks before deleting a student and deletes them as the dialog's action, so the dialog shows the
 * busy state and any error. Used by the list and the profile. Resolves `true` once deleted. The
 * message says how many groups lose the student; the groups themselves stay (D6).
 *
 * Deleting needs a permission (11-students.md); the mock user has it.
 */
export function confirmStudentDelete(
  dialogs: ConfirmDialog,
  students: StudentsService,
  student: { id: string; name: string; groupCount: number },
  language: LanguageCode
): Promise<boolean> {
  const message =
    student.groupCount === 0
      ? 'students.delete.message'
      : pluralKey(student.groupCount, language, {
          one: 'students.delete.messageWithGroupsOne',
          few: 'students.delete.messageWithGroupsFew',
          many: 'students.delete.messageWithGroupsMany',
          other: 'students.delete.messageWithGroupsOther'
        });
  return dialogs.confirm({
    title: 'students.delete.title',
    message,
    params: { name: student.name, count: formatNumber(student.groupCount, language) },
    confirmLabel: 'students.actions.delete',
    tone: 'danger',
    action: () => students.remove(student.id)
  });
}
