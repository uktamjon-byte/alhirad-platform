import { Component, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { formatDate, formatDateTime, formatFileSize } from '../../../../../core/i18n/intl-format';
import { Preferences } from '../../../../../core/preferences/preferences';
import { Access } from '../../../../access/access';
import { categoryLabel } from '../../data/library-options';
import { Material } from '../../data/library.models';
import { FormatTile } from '../format-tile/format-tile';
import { MaterialActionEvent, MaterialActions } from '../material-actions/material-actions';

@Component({
  selector: 'app-library-grid',
  imports: [FormatTile, MaterialActions, TranslocoPipe],
  templateUrl: './library-grid.html',
  styleUrl: './library-grid.scss'
})
export class LibraryGrid {
  protected readonly access = inject(Access);
  private readonly preferences = inject(Preferences);

  readonly items = input.required<readonly Material[]>();
  readonly action = output<MaterialActionEvent>();

  protected readonly categoryLabel = categoryLabel;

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
