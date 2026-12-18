import { Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SortEvent } from 'primeng/api';
import { TableModule } from 'primeng/table';

import { formatDate, formatDateTime, formatFileSize } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { Access } from '../../../../access/access';
import { categoryLabel } from '../../data/library-options';
import { Material, SortOption } from '../../data/library.models';
import { FormatTile } from '../format-tile/format-tile';
import { MaterialActionEvent, MaterialActions } from '../material-actions/material-actions';

type SortField = 'title' | 'size' | 'uploadedAt';

// PrimeNG sorts by column and direction; the Library sorts by one named option.
const sortFields: Readonly<Record<SortOption, { field: SortField; order: 1 | -1 }>> = {
  titleAsc: { field: 'title', order: 1 },
  titleDesc: { field: 'title', order: -1 },
  smallest: { field: 'size', order: 1 },
  largest: { field: 'size', order: -1 },
  oldest: { field: 'uploadedAt', order: 1 },
  newest: { field: 'uploadedAt', order: -1 }
};

// The list view, on PrimeNG's table in lazy mode: the table shows the page it's given and reports
// sort clicks; the page owns the sort, fetches, and keeps it in the URL.
@Component({
  selector: 'app-library-table',
  imports: [FormatTile, MaterialActions, TableModule, TranslocoPipe],
  templateUrl: './library-table.html',
  styleUrl: './library-table.scss'
})
export class LibraryTable {
  protected readonly access = inject(Access);
  /** The actions column is left out when the user may do none of its actions. */
  protected readonly showActions = computed(() =>
    ['library:download', 'library:edit', 'library:delete'].some((target) => this.access.can(target))
  );

  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly Material[]>();
  readonly sort = input.required<SortOption>();
  readonly sortChange = output<SortOption>();
  readonly action = output<MaterialActionEvent>();

  protected readonly categoryLabel = categoryLabel;
  protected readonly sortField = computed(() => sortFields[this.sort()].field);
  protected readonly sortOrder = computed(() => sortFields[this.sort()].order);
  // p-table takes a mutable array.
  protected readonly rows = computed(() => [...this.items()]);

  // By id, not by object: an edited item comes back as a new object, and rebuilding its row would
  // destroy the menu button that focus returns to when the edit dialog closes.
  protected readonly trackById = (_index: number, material: Material): string => material.id;

  protected onSort(event: SortEvent): void {
    const entry = Object.entries(sortFields).find(
      ([, sort]) => sort.field === event.field && sort.order === event.order
    );
    if (entry && entry[0] !== this.sort()) {
      this.sortChange.emit(entry[0] as SortOption);
    }
  }

  protected size(material: Material): string {
    return formatFileSize(material.size, this.preferences.language());
  }

  protected date(material: Material): string {
    return formatDate(material.uploadedAt, this.preferences.language());
  }

  protected dateTime(material: Material): string {
    return formatDateTime(material.uploadedAt, this.preferences.language());
  }
}
