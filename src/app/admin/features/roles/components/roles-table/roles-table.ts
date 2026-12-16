import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { TableModule } from 'primeng/table';

import { formatDate, formatDateTime, formatNumber } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { Role, RoleRow } from '../../data/roles.models';
import { userCountText } from '../../data/user-count';
import { RoleActionEvent, RoleActions } from '../role-actions/role-actions';

// The roles list on PrimeNG's table. The list is short, so there is no sorting or paging (D8): the
// page passes every matching role in order.
@Component({
  selector: 'app-roles-table',
  imports: [NgTemplateOutlet, RoleActions, RouterLink, TableModule, TranslocoPipe],
  templateUrl: './roles-table.html',
  styleUrl: './roles-table.scss'
})
export class RolesTable {
  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly RoleRow[]>();
  readonly action = output<RoleActionEvent>();

  // p-table takes a mutable array.
  protected readonly rows = computed(() => [...this.items()]);

  // By id, so an edited role keeps its row, and focus can return to its buttons.
  protected readonly trackById = (_index: number, row: RoleRow): string => row.role.id;

  protected number(value: number): string {
    return formatNumber(value, this.preferences.language());
  }

  protected userCount(role: Role): { key: string; count: string } {
    return userCountText(role.userCount, this.preferences.language());
  }

  protected date(role: Role): string {
    return formatDate(role.updatedAt, this.preferences.language());
  }

  protected dateTime(role: Role): string {
    return formatDateTime(role.updatedAt, this.preferences.language());
  }
}
