# UI Context

**Primary visual reference: the Vuexy Bootstrap 5 admin template** (`https://demos.pixinvent.com/vuexy-html-admin-template/html/vertical-menu-template/app-user-list.html`, stylesheet inspected 2026-11-04). We are **not** copying Vuexy's licensed code. We build original Angular components that follow the same visual language, in this app's own SCSS. Values below are our own tokens, derived from observation of the reference and adjusted where noted.

**Status:** the tokens, fonts, icons, and global primitives in this file were implemented on 2026-11-05 through [01-design-system.md](./features/01-design-system.md). The shell layout patterns were implemented the same day through [02-admin-dashboard-shell.md](./features/02-admin-dashboard-shell.md). Most shared components are not built yet. Anything still undecided is listed under [Open items](#open-items).

## Overall visual direction and theme

A clean, professional Bootstrap-5-based admin dashboard: sidebar + topbar shell, card-based content areas, and pill or soft-background badges and avatars for status and identity. Light and dark modes are both first-class.

The look follows Vuexy, with one deliberate difference: **WCAG 2.1 AA text contrast (4.5:1) takes priority over matching Vuexy exactly.** Vuexy's own palette fails AA in several places, so some values below differ from the reference.

## Branding

The product name is **alhirad AI**, shown with the logo mark in the sidebar header, following Vuexy.

- **Mark:** a vector trace of the logo supplied on 2026-11-05 (98.4% overlap with it), in `shared/ui/logo/` and `public/favicon.svg`. The supplied file is a JPG with its checkerboard background baked in, so it can't be used directly. Replace the trace if a vector original turns up.
- **Wordmark:** the "ALHIRAD EDUCATION" lettering isn't traced, because nothing uses it yet and it's unreadable at sidebar size.
- **Color:** `--app-logo-color`, `#860308` in light mode as sampled from the logo (10.34:1 on paper). That red is 1.20:1 on dark paper, so dark mode uses `#f0656a` (4.01:1).
- **Placement:** the sidebar header (including the off-canvas sidebar below `xl`), the rail, and the favicon. The topbar has no logo: below `xl` it would sit beside the menu button (removed 2026-11-17).

The logo is red and `primary` is purple. Changing `primary` to match would mean rechecking all contrast pairs (see [Open items](#open-items)).

## Theming mechanism

- **Bootstrap is compiled from its Sass source**, not loaded as precompiled CSS. Token overrides are Sass variables set before Bootstrap is imported, so generated rules (buttons, focus rings, subtle backgrounds, dark mode) all follow them.
- **Bootstrap's own variables are the primary token layer.** Use `$primary`, `--bs-primary-bg-subtle`, and so on wherever Bootstrap has a concept.
- **Custom properties use the `--app-*` prefix**, only for concepts Bootstrap lacks. The first is `--app-paper-bg`: Bootstrap has one body background, while this design separates page from paper (cards, dropdowns, modals).
- **Paper surfaces:** card, dropdown, modal, offcanvas, popover, toast, list group, and accordion all use `--app-paper-bg`. Map them with `var(--app-paper-bg)` rather than a Sass color, so they follow the color mode.
- **Color mode** is set by `data-bs-theme="light|dark"` on `<html>`. Every color must work in both modes; verify both before calling UI done.
- No hex values or magic numbers in component SCSS. Everything goes through these tokens.

## Color palette and CSS variable tokens

### Brand and status colors

The same solid values are used in both color modes. Text-on-solid comes from Bootstrap's `color-contrast()` with `$min-contrast-ratio: 4.5`, and the dark contrast color is `#2f2b3d`.

| Token | Value | Text on solid | Contrast | Vuexy observed |
|---|---|---|---|---|
| `primary` | `#6e63e6` | White | 4.57 | `#7367f0` (4.26, fails) |
| `secondary` | `#737682` | White | 4.52 | `#808390` (3.77, fails) |
| `success` | `#28c76f` | `#2f2b3d` | 6.19 | Same hue; white text fails at 2.21 |
| `info` | `#00bad1` | `#2f2b3d` | 5.83 | Same hue; white text fails at 2.35 |
| `warning` | `#ff9f43` | `#2f2b3d` | 6.71 | Same hue; white text fails at 2.04 |
| `danger` | `#d43f43` | White | 4.57 | `#ff4c51` (3.28, fails) |

### Soft ("label") colors

Used for status badges, avatar initials, and stat icons. `bg-label-{color}` is a thin wrapper over Bootstrap's native, mode-aware `--bs-{color}-bg-subtle` and `--bs-{color}-text-emphasis`.

The background is 16% of the color mixed into paper. Text is **not** the solid color (that fails AA on a tint); it uses these emphasis tokens:

| Color | Light text | Dark text |
|---|---|---|
| `primary` | `#5a50c4` | `#aaa3f2` |
| `secondary` | `#5f626d` | `#b0b2bb` |
| `success` | `#197d46` | `#4fd08a` |
| `info` | `#007786` | `#3dcbdc` |
| `warning` | `#9c6129` | `#ffb06a` |
| `danger` | `#b03337` | `#f0a0a2` |

### Neutrals and surfaces

| Role | Token | Light | Dark |
|---|---|---|---|
| Page background | `--bs-body-bg` | `#f7f8fa` | `#25293c` |
| Paper (cards, overlays) | `--app-paper-bg` | `#ffffff` | `#2f3349` |
| Heading text | `--bs-heading-color` | `#444050` | `#cfcde4` |
| Body text | `--bs-body-color` | `#5d5b67` | `#acabc1` |
| Muted text | `--bs-secondary-color` | `#6d6b77` | `#9a9cae` |
| Emphasis text | `--bs-emphasis-color` | `#2f2b3d` | `#ffffff` |
| Border | `--bs-border-color` | `#cfd5e1` | `#44485e` |
| Link | `--bs-link-color` | `#5a50c4` | `#a196f6` |

Light body text is darker than Vuexy's `#6d6b77`, because muted text needs that value to pass AA and must stay distinct from body text.

The light page is a near-white cool tint, `#f7f8fa` (user decision, 2026-12-09). The earlier `#f2f3f7` read as silver on a laptop screen, and so did the form controls inside cards, which take the page color. White paper stays distinct through its border and shadow rather than through a darker page. The border keeps a clear blue tint, because paler greys read as pinkish beside the page. It is 1.47:1 on paper, close to dark mode's 1.38:1. On the page, muted text is 4.92:1 and body text 6.26:1.

### Color usage rules

- Solid primary is for fills. For primary-colored text, use the link color or `.text-primary-emphasis`, not `.text-primary`: solid primary fails AA on the page background (4.13).
- Status must never rely on color alone; pair it with a label or icon.
- Use `.text-bg-{color}` for solid badges. A bare `.badge.bg-success` keeps white text and fails AA.

## Typography and font conventions

- **Font:** Public Sans (`@fontsource/public-sans`), weights 400, 500, and 600. Import `400.css`, `500.css`, and `600.css` rather than the `latin-*` files, so Latin Extended characters are available; extra subsets download only if used.
- **Cyrillic:** Noto Sans provides Russian, Tajik, and Uzbek letters, which Public Sans lacks. It is declared by hand in `_fonts.scss` with the `cyrillic` and `cyrillic-ext` subsets, because Tajik and Uzbek need extended letters such as `ғ қ ҳ ҷ` and Fontsource's per-subset files have no `unicode-range`. The language menu shows Cyrillic names on every page, so the regular weight always loads.
- **Stack:** `"Public Sans", "Noto Sans", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- **Base:** `0.9375rem` (15px), line-height `1.375`, weight 400.

| Level | Size | Weight |
|---|---|---|
| `h1` | `2.875rem` | 500 |
| `h2` | `2.375rem` | 500 |
| `h3` | `1.75rem` | 500 |
| `h4` | `1.5rem` | 500 |
| `h5` | `1.125rem` | 500 |
| `h6` | `0.9375rem` | 500 |

Heading line-height is `1.37`. A page title is the page's `h1` styled as `.h4`, because admin pages are dense; the semantic level and the visual size are chosen separately.

## Border-radius, spacing, and elevation

| Token | Value | Use |
|---|---|---|
| `$border-radius-sm` | `0.25rem` | Small controls, badges |
| `$border-radius` | `0.375rem` | Default: buttons, inputs, cards, dropdowns |
| `$border-radius-lg` | `0.5rem` | Modals |
| `$border-radius-xl` | `0.625rem` | Large feature surfaces |
| `$border-radius-pill` | `50rem` | Pills, avatars |

- **Motion:** `$app-transition-fast` (`0.15s`) for small state changes such as dropdowns and the sidebar rail, `$app-transition-base` (`0.25s`) for content that moves, such as submenus, and `$app-transition-slow` (`0.6s`) for one-time entrances such as the topbar greeting. Use Bootstrap's `transition()` mixin, which turns transitions off under `prefers-reduced-motion`. A clickable card may use `.card-lift`, which raises it by `$app-lift` with a larger shadow on hover. Content that changes by itself, such as the Dashboard's carousel, needs a pause button and starts paused under `prefers-reduced-motion` (2026-12-16). Keyframe animations play once, never loop, and are turned off with `animation: none` under `@media (prefers-reduced-motion: reduce)`. See [code-standards.md](./code-standards.md#styling-rules) for how to declare them in components.
- **Spacing:** Bootstrap's stock `$spacer` scale, with no custom steps. Card padding and page gutters are `1.5rem`.
- **Breakpoints:** Bootstrap's stock values. The shell's layout switch is at `xl` (1200px).
- **Container:** `.container-xxl` is capped at `1440px` instead of Bootstrap's 1320px.
- **Surface separation:** every paper surface has a 1px `--bs-border-color` border. Cards, the topbar, and overlays also have a shadow, and the fixed sidebar has only its border.
- **Elevation:** cards use `$box-shadow-sm`, through a `.card` rule, and dropdowns use `$box-shadow`. `$enable-shadows` stays off, because it also adds inset shadows to buttons and inputs.

| Token | Value |
|---|---|
| `$box-shadow-sm` | `0 0.125rem 0.5rem 0 rgba($border-color-dark, 0.15)` |
| `$box-shadow` | `0 0.1875rem 0.75rem 0 rgba($border-color-dark, 0.17)` |
| `$box-shadow-lg` | `0 0.25rem 1.125rem 0 rgba($border-color-dark, 0.19)` |

Light shadows use the slate `$border-color-dark` because the earlier `#2f2b3d` read as warm against the page. Dark mode uses the same geometry with `rgba(19, 17, 32, …)` at opacity `0.18`, `0.2`, and `0.22`. It can't share the light color: `#44485e` is lighter than the dark page, so the shadow would glow.

## Component library and its intended role

| Library | Role | Status |
|---|---|---|
| Bootstrap 5 | Foundation: grid, utilities, forms, buttons, cards, plus our soft layer | Active, compiled from Sass source |
| `@ng-bootstrap/ng-bootstrap` | Angular-native interactive primitives that reuse Bootstrap's CSS: modal, dropdown, offcanvas, tooltip/popover, accordion, nav/tabs, pagination, toast | Active in the lazy shell |
| PrimeNG (community build, styled through our preset) | **The list-page toolkit** (decided 2026-12-03): `p-table`, `p-paginator`, `p-select`, `pInputText` with `p-iconfield`, and `p-selectbutton`. Themed only through `shared/primeng/app-preset.ts`, which maps PrimeNG's tokens to our CSS variables. Never left on a stock theme. | Configured on the admin route |
| `@angular/cdk` | Supporting primitives (overlay, a11y, layout) as needed by the above | Layout used by the lazy shell |

**Rules:**

- Use PrimeNG for list pages: the table, paginator, filter and sort selects, search input, and view switch. Keep Bootstrap and `ng-bootstrap` for everything else: buttons, cards, form fields in dialogs, modals, dropdown menus, tooltips, and toasts.
- Never install a `-lts` PrimeNG build without a paid licence key: it injects a scrolling "invalid license" banner into the page at runtime.
- Keep `ng-bootstrap`, PrimeNG, and CDK out of the eagerly loaded root. See the budget rule in [architecture.md](./architecture.md).

## Component conventions

| Component | Convention |
|---|---|
| Primary action | `.btn-primary`, icon + text label. At most one per page or section |
| Icon button | `.btn-icon` (`2.5rem`), or `.btn-icon.btn-icon-sm` (`2rem`) in table rows: a transparent square button for icon-only controls, with a soft secondary hover. Needs an `aria-label` and a matching tooltip. The glyph is shifted down by `$app-icon-optical-offset` (0.08em), because Tabler's font metrics place icons about 2px above centre (fixed 2026-12-04). Add `.btn-icon-danger` for a destructive row action such as Delete: `--bs-danger-text-emphasis` glyph with a `--bs-danger-bg-subtle` hover (added 2026-12-04) |
| Secondary action | `.btn-label-secondary` (soft button). On hover, the fill and text stay and an emphasis-colored border appears, because a stronger tint would fail AA |
| Destructive action | `.btn-danger`, behind a confirmation |
| Status badge | `.badge.bg-label-{color}` with a text label |
| Avatar | Round, `2.5rem` (`.avatar`), `2rem` (`.avatar-sm`), or `3.5rem` (`.avatar-lg`, for state icons). Image if one exists, otherwise soft initials or a soft icon |
| Card | `.card` on paper, with a border and `$box-shadow-sm` |
| Highlight card | `$app-highlight-bg`: a gradient from `$primary` to a darker primary, so white text stays at 4.5:1 or better everywhere. One per page at most (Dashboard, 2026-12-16) |
| Small drawings | Slim progress bar `$app-progress-height-sm`, status ring `$app-ring-*`, bar chart `$app-chart-*`, in SVG and CSS with no chart library (Dashboard, 2026-12-16). Every figure is also text, and colors come from the Bootstrap palette. They animate once on load |
| Dropdown | `ngbDropdown` with `display="static"` and `.dropdown-menu-end` where needed, so the menu keeps its position while it fades out. Hover uses the soft secondary tint, the selected item the soft primary tint with `ti-check`. Opens and closes with a fade and a `0.25rem` shift over `$app-transition-fast`. Closed menus stay laid out to fade, so `_dropdown.scss` forces them to `position: absolute`; ng-bootstrap's `container="body"` otherwise leaves an inline `position: static` that stretches the menu's container |
| Form control | Bootstrap form markup; focus shows a primary border and soft primary shadow |
| Active sidebar item | **Solid** primary with white text. Vuexy's gradient fades to 70% and loses AA contrast, so it is not used |

Every data view defines loading, empty, and error states. Feature specs may add to these conventions but should not contradict them.

### Application-wide UI standards

Buttons, action loading, modals, toasts, forms, common states, tables, pagination, and the modal-versus-page choice for create and edit are defined in [01-design-system.md → Part B](./features/01-design-system.md#part-b--application-wide-ui-standards), decided 2026-12-02. The principles:

- **PrimeNG widgets, feature-owned behavior.** List pages are built from PrimeNG (decided 2026-12-03). There is still no app-wide grid wrapper and no pagination service. Each feature owns its data, filters, sort, page, and fetching, uses `p-table` in lazy mode, and keeps its state in the URL through `shared/list/`.
- **Extract only proven duplication.** A piece moves to `shared/ui/` when two or more features need the same presentation, and it carries no feature logic.
- The coding rules behind this, including the `NgbModal` injector rule, are in [code-standards.md](./code-standards.md#angular-specific-development-conventions).

### Shared component inventory

Bootstrap and `ng-bootstrap` cover buttons, cards, dropdowns, tabs, pagination, and tooltips directly, so those need no wrapper. A new item is built only when its first consumer arrives.

| Item | Form | Status |
|---|---|---|
| Soft backgrounds, soft buttons | Global CSS | Built |
| Avatar, including `.avatar-lg` | Global CSS | Built |
| Avatar helpers: `initials()`, and `avatarTone()` for one soft tone per person | `shared/ui/avatar/avatar.ts` | Moved from Groups and Teacher Ratings 2026-12-09, when Students became the third user |
| Icon button, including `.btn-icon-sm` | Global CSS | Built |
| Table look on top of PrimeNG (uppercase header, card-edge padding, `.table-actions`, `.text-tabular`) | Global CSS, `_table.scss` | Built 2026-12-02, moved to `p-table` 2026-12-03 |
| Confirm dialog | `ConfirmDialog` service over `NgbModal`, provided on the interface route | Built 2026-12-02 |
| Toasts | `Toasts` service and `app-toast-host`, plain Bootstrap toast markup | Built 2026-12-02 |
| Empty state | `app-empty-state`, `empty` and `error` variants | Built 2026-12-02 |
| Form field (label, help, error) | `app-form-field` for Reactive Forms | Built 2026-12-02 |
| PrimeNG setup and theme | `providePrimeNgSetup()` and `AppPreset` in `shared/primeng/` | Built 2026-12-03 |
| List URL helpers | `shared/list/list-params.ts`: `readOption`, `readPage`, `readPageSize`, `unlessDefault` | Extracted from the Library 2026-12-02 |

## Layout patterns and reusable UI conventions

The target shape is a fixed/collapsible left sidebar with a nested, icon-led navigation menu; a topbar with a greeting, language and theme controls, and a user menu; card-based content panels; and a consistent table pattern (avatar + name, soft status badges, action menu) for list pages. The shell is built in `src/app/admin/`. The table conventions are defined, and Library is the first feature table.

**Status pages** (Not Found now; Access Denied later) sit outside every layout: a centered card on the page background with the logo, the status code in `.text-primary-emphasis`, an `h1` styled as `.h4`, a muted message, and one primary action. Access Denied will be its own page with its own text, sharing only this presentation.

The patterns below are built, and stay proposed until [02-admin-dashboard-shell.md](./features/02-admin-dashboard-shell.md) is confirmed. Measurements come from the Vuexy page's HTML, CSS, and JS, inspected on 2026-11-04 but not in a rendered browser, so hover animation and timing are unverified.

### Shell frame

- **Sidebar:** `16.25rem` expanded, `4.375rem` collapsed. Fixed at `xl` and above, off-canvas below. Its menu scrolls independently when taller than the viewport.
- **Topbar:** fixed, detached floating card with a border, `$border-radius`, `$box-shadow-sm`, `1rem` top margin, and `1.5rem` side gutters (`1rem` on narrow screens).
- **Topbar start:** below `xl`, the menu button only. From `xl`, the [greeting](#topbar-greeting).
- **Page:** scrolls under the fixed topbar. No footer.
- **Menu links:** `.5rem` / `.75rem` padding, `.375rem` gap. Section headers are small, non-interactive uppercase labels. Nesting is limited to one level.
- **Dropdowns:** see [Component conventions](#component-conventions). Aligned to the end of the topbar. One open at a time; outside click and `Esc` close it. Must fit the viewport at 320px.

### Sidebar item states

| State | Treatment |
|---|---|
| Default | Icon + label in body text color |
| Hover | Subtle neutral tint: `--bs-secondary-bg-subtle` with `--bs-secondary-text-emphasis` |
| Active leaf (top-level or nested) | Solid primary, contrast text, soft primary shadow |
| Active group parent | Neutral tint only, never primary, so a single item reads as current |
| Nested item | No icon; a small round bullet, filled when active |
| Group open/closed | The submenu animates its height and opacity while `ti-chevron-right` rotates to point down, all over `$app-transition-base`; `aria-expanded` reflects the state |

**Collapsed rail:** shows the logo mark and item icons only. The brand name is visually hidden, and the collapse toggle appears only when the rail expands temporarily, because the rail can't fit both. The active item stays highlighted, and an active nested item gives its parent icon the parent-active style. Hover or keyboard focus (or a tap on touch devices) expands the sidebar temporarily **over** the content, without moving it or changing the saved collapsed state.

### Page header

Vuexy has no equivalent, so this is our own pattern. It's the first element in the content container, scrolls with the page, and has no background of its own.

- **Start:** page title, with the breadcrumb directly below it.
- **End:** secondary actions, then the primary action last. No end region if a page has no actions.
- **Breadcrumb:** below the title at every width, read by the page header from the page's own route (moved back from the topbar on 2026-11-17). Bootstrap `breadcrumb` markup in `<nav aria-label="Breadcrumb">`, starting with a linked Dashboard. Group labels such as Users are plain text. Sidebar section labels never appear. The last crumb is unlinked with `aria-current="page"`. Hidden on Dashboard itself.
- **Labels:** action labels stay visible at all widths.

### Topbar greeting

From `xl`, the left of the topbar greets the user (added 2026-11-17, in `admin/admin-greeting/`):

- **Text:** a time-of-day greeting with the first name, such as "Good afternoon, Aziza", over the date in muted text. Morning is 05:00–11:59, afternoon 12:00–16:59, and evening from 17:00. Night (22:00–04:59) reuses the evening text, because "Good night" is a farewell in English. The greeting and date update each minute.
- **Icon:** a `$app-greeting-size` circle with its own scene per time of day, from `$app-greeting-scenes`, the same in both color modes: morning is `ti-sunrise` on peach to orange, afternoon `ti-sun-high` on yellow to gold, evening `ti-sunset` in white on coral to violet, and night `ti-moon-stars` in pale gold on deep indigo. Each has a soft glow in its color. Not `ti-sun` or `ti-moon`, which are the theme toggle beside it.
- **Date:** formatted for the active language with `Intl`. Chrome and Edge have no Tajik date data, so Tajik shows `17.11.2026`.
- **Motion:** once, when the shell first renders, not on page changes. The circle scales in and sends out one glow ring. The icon moves to match its scene, inside the circle: the sunrise rises, the afternoon sun spins in, the sunset sinks in from above, and the moon rocks into place. Then the text fades up. All over `$app-transition-slow`; no motion under `prefers-reduced-motion`.

### Responsive behavior

| Width | Sidebar | Topbar | Page header |
|---|---|---|---|
| `xxl` | Fixed, collapsible | Full controls, content capped at 1440px | One row |
| `xl` | Fixed, collapsible | Greeting and full controls | One row |
| `md`–`lg` | Off-canvas | Menu button replaces the greeting | One row |
| `sm` | Off-canvas | Menu button | One row, wrapping if needed |
| `xs` | Off-canvas, full `16.25rem` width | Reduced gutters, all controls kept | Stacked: title and breadcrumb, then actions |

- Crossing `xl` while the off-canvas sidebar is open closes it.
- The desktop collapsed state is ignored below `xl` and returns unchanged above it.
- The collapse toggle shows only at `xl` and above: `ti-layout-sidebar-left-collapse` when expanded, `ti-layout-sidebar-left-expand` when collapsed. The close button (`ti-x`) shows only below `xl`.
- No horizontal page scroll at any width. Check 320px specifically.

- Sidebar labels wrap, because some languages are much longer than English. A breadcrumb too long for the page header shortens each crumb with an ellipsis, and a greeting too long for the topbar does the same, so the controls stay inside the card.

Use logical properties (`margin-inline-start`, etc.) in custom SCSS, so RTL stays possible at no cost.

## Icon system

**Tabler Icons webfont** (`@tabler/icons-webfont`), used as `<i class="ti ti-users" aria-hidden="true"></i>`.

**The app ships a curated subset, not Tabler's full stylesheet.** The full CSS is 240.5 kB and would break the 500 kB initial budget.

- **A class that isn't in the allowlist renders blank, with no error.** To add an icon: add its name to `src/styles/icons.txt`, run `npm run icons:generate`, and commit both files.
- **`scripts/icons.mjs`** has two jobs:
  - **Generate:** read the installed Tabler stylesheet and write `_tabler-icons.generated.scss`, with the `.ti` base rule, one rule per listed icon, and `@font-face` rules only for the font chunks those icons need, limited by `unicode-range` to the used glyphs. Fail on any name Tabler doesn't have.
  - **Check:** scan `src/**/*.{html,ts}` for `ti-*` class names. Fail if one isn't in the allowlist, or if the generated file doesn't match a fresh generation, which also catches a Tabler upgrade.
- **The checker is required, not optional,** because of the silent failure above. `package.json` gets `icons:generate`, `icons:check`, and a `prebuild` hook running the check.
- The generated file is committed, so `ng serve` and `ng build` work without an extra step.

### Initial allowlist

This list is the source of truth for `src/styles/icons.txt`, which holds these 45 icons. Do not add icons nothing uses. The names were verified against the installed `@tabler/icons-webfont@3.50.0`.

```text
ti-books                          ti-layout-sidebar-left-expand     ti-sparkles
ti-calendar-check                 ti-logout                         ti-stairs-up
ti-category                       ti-menu-2                         ti-star
ti-checklist                      ti-moon                           ti-sun
ti-chevron-right                  ti-plus                           ti-upload
ti-language                       ti-check                          ti-user
ti-layout-sidebar-left-collapse   ti-smart-home                     ti-users
ti-users-group                    ti-x
ti-moon-stars                     ti-sun-high                       ti-sunrise
ti-sunset
ti-alert-circle                   ti-alert-triangle                 ti-circle-check
ti-inbox                          ti-info-circle
ti-arrow-down                     ti-arrow-up                       ti-book
ti-chevron-left                   ti-file-type-doc                  ti-file-type-pdf
ti-file-type-ppt                  ti-file-type-xls                  ti-layout-grid
ti-list                           ti-refresh                        ti-search
ti-selector
```

The shared UI components added `ti-alert-circle` through `ti-info-circle`, and Library slice 1 added the last thirteen (2026-12-02).
- Write the full class name as a literal string, in templates and in TypeScript. Never build one (`'ti-' + name`): the checker can't see it.
- Decorative icons get `aria-hidden="true"`. Icon-only controls need an `aria-label`.
- Outline icons only. Filled icons are a separate Tabler stylesheet and are not part of the subset.

## Accessibility baseline

- WCAG 2.1 AA text contrast in both color modes. Any new color pair must be checked.
- Visible keyboard focus on all interactive elements.
- Transitions respect `prefers-reduced-motion`.
- Landmarks: `<aside>` holding `<nav aria-label="Main">`, `<header>` for the topbar, `<main>` for routed content.
- A "Skip to content" link is the first focusable element.
- The active link has `aria-current="page"`, and focus moves to the page's `h1` when the path changes. A change to the query alone (a list's search, filters, sort, page, or view) keeps focus where it is, otherwise typing in a search box would lose focus after every debounce (fixed 2026-12-02).
- Overlays trap focus and return it to their trigger on close.
- When a focused control is removed or disabled (a footer that swaps buttons, a row that's removed), move focus to the next sensible control. Otherwise focus falls to `<body>`, and a modal no longer hears `Esc`.
- In the collapsed rail, labels stay available to assistive technology.

## Open items

Each row gives the interim to use until it's decided. An interim isn't a decision.

| Question | Why it matters | Interim |
|---|---|---|
| Should control borders meet WCAG 1.4.11 (3:1 non-text contrast)? | Measured against paper, the border token is 1.47:1 in light and 1.38:1 in dark. Passing needs a separate, darker control border, which changes the look. | Vuexy-style border |
| Should form controls sit on paper rather than the page color? | Bootstrap defaults them to `--bs-body-bg`, so inputs show as tinted wells inside cards. Tables were moved to paper with the table conventions on 2026-12-02. | Bootstrap default |
| Is the product name "alhirad AI", "Alhirad", or "Alhirat"? | The app says "alhirad AI", the logo says "ALHIRAD EDUCATION", and the logo was introduced as "Alhirat". | "alhirad AI" |
| Should `primary` change from purple to match the red logo? | The logo and the interface currently use different brand colors. Changing it means rechecking every contrast pair. | Purple `primary` |
| Is a "System" theme wanted? | It affects how `data-bs-theme` gets set. | Light and dark only |
