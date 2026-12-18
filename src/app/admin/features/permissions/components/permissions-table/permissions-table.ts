import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TableModule } from 'primeng/table';

import { formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { Access } from '../../../../access/access';
import { PermissionDetails } from '../../../../access/permissions.models';
import { roleCountText } from '../../data/role-count';

/** A permission with its name in the interface language. */
export interface PermissionRow extends PermissionDetails {
  name: string;
  /** Groups the rows. */
  moduleId: string;
}

// The permissions list on PrimeNG's table, under a heading for each module. The list is short, so
// there is no sorting or paging: the page passes every matching permission in order. The table is
// lazy only so that PrimeNG doesn't sort the groups by module id.
@Component({
  selector: 'app-permissions-table',
  imports: [NgTemplateOutlet, NgbTooltip, RouterLink, TableModule, TranslocoPipe],
  templateUrl: './permissions-table.html',
  styleUrl: './permissions-table.scss'
})
export class PermissionsTable {
  protected readonly access = inject(Access);
  /** The actions column is left out when the user may do none of its actions. */
  protected readonly showActions = computed(() =>
    ['permissions:edit', 'permissions:delete'].some((target) => this.access.can(target))
  );

  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly PermissionRow[]>();
  readonly delete = output<PermissionRow>();

  // p-table takes a mutable array.
  protected readonly rows = computed(() => [...this.items()]);

  protected readonly trackById = (_index: number, row: PermissionRow): string => row.permission.id;

  protected number(value: number): string {
    return formatNumber(value, this.preferences.language());
  }

  protected roleCount(row: PermissionRow): { key: string; count: string } {
    return roleCountText(row.roles.length, this.preferences.language());
  }
}
