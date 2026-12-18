import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { Logo } from '../../shared/ui/logo/logo';

// Shared by every interface, outside every layout, like Not Found. Guards redirect here. The link
// goes to '/', where each interface picks a page the user may open. A route with `data.noHome` is for
// users who may open nothing, so the link would only lead back here.
@Component({
  selector: 'app-access-denied-page',
  imports: [Logo, RouterLink, TranslocoPipe],
  templateUrl: './access-denied-page.html',
  host: { class: 'd-flex align-items-center min-vh-100 py-4' }
})
export class AccessDeniedPage {
  protected readonly noHome = inject(ActivatedRoute).snapshot.data['noHome'] === true;
}
