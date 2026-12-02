import { Injectable, signal } from '@angular/core';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

// Records the title key of the deepest route that sets `title`. The router creates this in the
// root injector, where Transloco doesn't exist, so translated-title.ts translates the key on the
// shared lazy route.
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly keyState = signal<string | undefined>(undefined);

  readonly key = this.keyState.asReadonly();

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.keyState.set(this.buildTitle(snapshot));
  }
}
