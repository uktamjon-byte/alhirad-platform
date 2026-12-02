import { BreakpointObserver } from '@angular/cdk/layout';
import {
  Component,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { filter, map, skip } from 'rxjs';

import { Sidebar } from '../sidebar/sidebar';
import { Topbar } from '../topbar/topbar';

// Bootstrap's xl breakpoint.
const desktopQuery = '(min-width: 1200px)';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, Sidebar, Topbar, TranslocoPipe],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
  host: { '(document:pointerdown)': 'onDocumentPointerDown($event)' }
})
export class AdminLayout {
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly injector = inject(Injector);
  private readonly offcanvas = inject(NgbOffcanvas);
  private readonly router = inject(Router);

  private readonly desktopSidebar = viewChild<ElementRef<HTMLElement>>('desktopSidebar');
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly offcanvasSidebar = viewChild.required<TemplateRef<unknown>>('offcanvasSidebar');

  private readonly hovered = signal(false);
  private readonly focused = signal(false);
  private readonly tapped = signal(false);

  protected readonly isDesktop = toSignal(
    this.breakpoints.observe(desktopQuery).pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched(desktopQuery) }
  );
  protected readonly collapsed = signal(false);
  protected readonly rail = computed(
    () => this.collapsed() && !this.hovered() && !this.focused() && !this.tapped()
  );

  constructor() {
    effect(() => {
      if (this.isDesktop()) {
        this.offcanvas.dismiss();
      }
    });

    // The first event is the initial page load, which must not move focus.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        skip(1),
        takeUntilDestroyed()
      )
      .subscribe(() => this.focusPageTitle());
  }

  protected toggleCollapse(): void {
    this.collapsed.update((collapsed) => !collapsed);
    this.hovered.set(false);
    this.focused.set(false);
    this.tapped.set(false);
  }

  protected openOffcanvas(): void {
    this.offcanvas.open(this.offcanvasSidebar(), {
      ariaLabelledBy: 'sidebar-brand',
      panelClass: 'app-sidebar-offcanvas'
    });
  }

  protected closeOffcanvas(): void {
    this.offcanvas.dismiss();
  }

  protected onNavigated(): void {
    this.closeOffcanvas();
    this.tapped.set(false);
  }

  protected onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'mouse') {
      this.hovered.set(true);
    }
  }

  protected onPointerLeave(): void {
    this.hovered.set(false);
  }

  protected onTap(): void {
    this.tapped.set(true);
  }

  // Keyboard focus only: a mouse click must not hold the sidebar open after the pointer leaves.
  protected onFocusIn(event: FocusEvent): void {
    if ((event.target as HTMLElement).matches(':focus-visible')) {
      this.focused.set(true);
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.desktopSidebar()?.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.focused.set(false);
    }
  }

  protected onDocumentPointerDown(event: Event): void {
    if (!this.desktopSidebar()?.nativeElement.contains(event.target as Node)) {
      this.tapped.set(false);
    }
  }

  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  private focusPageTitle(): void {
    afterNextRender(
      () => {
        // Queued behind ng-bootstrap's focus restore, which would otherwise take focus back when
        // the navigation came from an overlay.
        setTimeout(() =>
          this.main().nativeElement.querySelector('h1')?.focus({ preventScroll: true })
        );
      },
      { injector: this.injector }
    );
  }
}
