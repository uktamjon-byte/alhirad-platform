import { EnvironmentProviders, inject, provideEnvironmentInitializer } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { TranslocoService } from '@jsverse/transloco';
import { of, switchMap } from 'rxjs';

import { PageTitleStrategy } from './page-title-strategy';

const appName = 'alhirad AI';

// Sets the tab title to "<Page> · alhirad AI", again whenever the page or the language changes.
// Pages without a title show the app name alone.
export function provideTranslatedTitle(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    const title = inject(Title);
    const transloco = inject(TranslocoService);

    toObservable(inject(PageTitleStrategy).key)
      .pipe(switchMap((key) => (key ? transloco.selectTranslate(key) : of(null))))
      .subscribe((page) => title.setTitle(page ? `${page} · ${appName}` : appName));
  });
}
