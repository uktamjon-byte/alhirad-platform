import { CanDeactivateFn } from '@angular/router';

/** A page that may hold unsaved changes. It asks the user itself, through ConfirmDialog. */
export interface UnsavedChanges {
  canLeave(): boolean | Promise<boolean>;
}

// The one guard that isn't about access: leaving a dirty full-page form asks "Discard changes?"
// (01-design-system.md, B10). It covers links, the breadcrumb, Back, and Cancel.
export const unsavedChangesGuard: CanDeactivateFn<UnsavedChanges> = (page) => page.canLeave();
