import { Injectable, computed, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Preferences } from '../../core/preferences/preferences';
import { menuWith } from '../admin-navigation';
import { findTarget, permissionModules } from './permission-targets';
import { PermissionsService } from './permissions.service';

/**
 * What the signed-in user may open and do. It only decides what the interface shows: the backend
 * must check every request itself (15-permissions.md → Who enforces what).
 */
@Injectable()
export class Access {
  private readonly permissions = inject(PermissionsService);
  private readonly preferences = inject(Preferences);

  /** The sidebar's menu, with only the links the user may open. */
  readonly menu = computed(() =>
    menuWith(this.permissions.menuEntries(), this.preferences.language(), (route) =>
      this.canOpen(route)
    )
  );

  /** The first page in the menu, where `/` leads, or null when the user may open none. */
  readonly landingPage = computed(
    () =>
      this.menu()
        .flatMap(({ items }) => items)
        .flatMap((item) => item.children ?? [item])[0]?.route ?? null
  );

  /**
   * Whether the user may open the page or do the action with this target id, such as
   * `library:delete`. Reads signals, so templates and computeds follow changes. Anything without a
   * permission is open to everyone (D9).
   */
  can(targetId: string): boolean {
    // A mistyped id would otherwise count as having no permission, and silently be open.
    if (!findTarget(targetId)) {
      throw new Error(`Unknown permission target: ${targetId}`);
    }
    return !this.permissions.deniedTargets().has(targetId);
  }

  /**
   * Whether the user may open the page at this route, such as `/groups/group-1`: a page and the
   * pages under it share their module's page access. For links built from data, such as
   * breadcrumbs; links written in a template ask `can()` with the target id.
   */
  canOpen(route: string): boolean {
    const path = route.split(/[?#]/)[0];
    const module = permissionModules.find(
      (candidate) => path === candidate.route || path.startsWith(`${candidate.route}/`)
    );
    return !module || this.can(`${module.id}:view`);
  }
}

/** Sends the user to Access Denied, never to Not Found, unless they have the target. */
export function requireAccess(targetId: string): CanActivateFn {
  return () => inject(Access).can(targetId) || inject(Router).parseUrl('/access-denied');
}
