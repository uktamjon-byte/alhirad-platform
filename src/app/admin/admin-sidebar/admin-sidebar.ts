import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive
} from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { filter } from 'rxjs';

import { Logo } from '../../shared/ui/logo/logo';
import { Access } from '../access/access';
import { NavGroup } from '../admin-navigation';

const activeMatch: IsActiveMatchOptions = {
  paths: 'subset',
  queryParams: 'ignored',
  fragment: 'ignored',
  matrixParams: 'ignored'
};

@Component({
  selector: 'app-admin-sidebar',
  imports: [Logo, RouterLink, RouterLinkActive, TranslocoPipe],
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.scss'
})
export class AdminSidebar {
  private readonly router = inject(Router);
  private readonly navigationEnd = toSignal(
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd))
  );
  private readonly openGroups = signal<ReadonlySet<string>>(new Set());

  readonly collapsed = input(false);
  readonly rail = input(false);
  readonly offcanvas = input(false);
  readonly toggleCollapse = output<void>();
  readonly closeRequest = output<void>();
  readonly navigated = output<void>();

  protected readonly sections = inject(Access).menu;
  protected readonly activeGroup = computed(() => {
    this.navigationEnd();
    return this.sections()
      .flatMap((section) => section.items)
      .find((item): item is NavGroup =>
        !!item.children?.some((child) => this.router.isActive(child.route, activeMatch))
      )?.id;
  });

  constructor() {
    effect(() => {
      const group = this.activeGroup();
      if (group) {
        this.openGroups.update((open) => new Set(open).add(group));
      }
    });
  }

  protected isOpen(group: NavGroup): boolean {
    return this.openGroups().has(group.id);
  }

  protected toggleGroup(group: NavGroup): void {
    this.openGroups.update((open) => {
      const next = new Set(open);
      if (!next.delete(group.id)) {
        next.add(group.id);
      }
      return next;
    });
  }
}
