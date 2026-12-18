import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { EmptyState } from '../../../../../shared/ui/empty-state/empty-state';
import { Access } from '../../../../access/access';
import { RolePermissions } from '../../../../access/permissions.models';
import { PermissionsService } from '../../../../access/permissions.service';

/**
 * How many permissions a role has, by module, on the role's page. It loads and fails on its own, so
 * the rest of the page still shows (15-permissions.md).
 */
@Component({
  selector: 'app-role-permissions-card',
  imports: [EmptyState, RouterLink, TranslocoPipe],
  templateUrl: './role-permissions-card.html',
  host: { class: 'card' }
})
export class RolePermissionsCard {
  protected readonly access = inject(Access);
  private readonly permissions = inject(PermissionsService);
  private readonly preferences = inject(Preferences);

  readonly roleId = input.required<string>();

  private requestId = 0;
  private readonly data = signal<RolePermissions | null>(null);
  protected readonly failed = signal(false);

  protected readonly view = computed(() => {
    const data = this.data();
    if (!data) {
      return null;
    }
    const language = this.preferences.language();
    const { modules, granted, locked } = data;
    const total = modules.reduce((sum, { permissions }) => sum + permissions.length, 0);
    return {
      /** Every permission is off limits for this role (D10). */
      allLocked: locked.size === total,
      count: formatNumber(granted.size, language),
      total: formatNumber(total, language),
      modules: modules
        .map(({ module, permissions }) => ({
          module,
          granted: permissions.filter(({ id }) => granted.has(id)).length,
          total: formatNumber(permissions.length, language)
        }))
        .filter((group) => group.granted > 0)
        .map((group) => ({ ...group, count: formatNumber(group.granted, language) }))
    };
  });

  constructor() {
    effect(() => {
      this.roleId();
      untracked(() => void this.load());
    });
  }

  protected async load(): Promise<void> {
    const request = ++this.requestId;
    this.data.set(null);
    this.failed.set(false);
    try {
      const data = await this.permissions.forRole(this.roleId());
      // A reply for a role the page has since left is dropped.
      if (request === this.requestId) {
        this.data.set(data);
      }
    } catch {
      if (request === this.requestId) {
        this.failed.set(true);
      }
    }
  }
}
