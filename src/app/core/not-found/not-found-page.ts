import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { Logo } from '../../shared/ui/logo/logo';

// Shared by every interface, outside every layout. The link goes to '/', where the app decides each
// user's landing page, so this page needs no knowledge of interfaces or roles. A missing route
// only: a page the user may not open gets its own Access Denied page.
@Component({
  selector: 'app-not-found-page',
  imports: [Logo, RouterLink, TranslocoPipe],
  templateUrl: './not-found-page.html',
  host: { class: 'd-flex align-items-center min-vh-100 py-4' }
})
export class NotFoundPage {}
