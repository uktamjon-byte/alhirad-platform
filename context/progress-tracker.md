# Progress Tracker

## Current phase and goal

**Phase 0 — Foundation.** Goal: establish product documentation, the persistent `context/` structure, and the frontend dependency stack before any feature UI is built. The design system and admin shell are built; no business feature pages exist yet.

## Completed

- Analyzed two reference admin templates (TailwindAdmin, and primarily **Vuexy**, a Bootstrap 5 admin template) to define the target design system — see `ui-context.md`.
- Wrote root `product-overview.md` and `product-scope.md`: full functional requirements captured with Confirmed/Partially defined/TODO/Future tags; current phase (admin panel only) fenced off from future scope.
- Decided and installed the frontend dependency stack: `bootstrap@5.3.8` (already present), `@ng-bootstrap/ng-bootstrap@19.0.1`, `@popperjs/core@2.11.8`, `@angular/cdk@20.2.14`, `primeng@20.5.1-lts`, `@fontsource/public-sans@5.3.0`, `@tabler/icons-webfont@3.50.0` — all pinned to versions compatible with the installed Angular `20.3.34`. Verified with `npm audit` (0 vulnerabilities from these packages) and a clean `ng build` (443.72 kB initial bundle, under the 500 kB budget).
- Established this `context/` documentation structure (`CLAUDE.md`, the six context files, `context/features/README.md`).
- Wrote the first feature spec, [02-admin-dashboard-shell.md](./features/02-admin-dashboard-shell.md) (draft, not yet reviewed), from a direct inspection of the Vuexy page's HTML, CSS, and JS.
- Decided the design-system foundations (2026-11-04), recorded in `ui-context.md`: Bootstrap from Sass source, a Vuexy-based palette adjusted for WCAG AA, PrimeNG moving to community `20.4.0`, and a curated Tabler icon subset under the existing 500 kB budget.
- Wrote [01-design-system.md](./features/01-design-system.md). No code or config has changed yet.
- Implemented [01-design-system.md](./features/01-design-system.md) (2026-11-05): Bootstrap from Sass, tokens in both modes, Public Sans, the 23-icon subset with `scripts/icons.mjs`, the soft layer, avatar, and a temporary reference page at `/design-system`. PrimeNG is now community `20.4.0`. Initial bundle: 427.2 kB. `ng build`, `ng test`, and `icons:check` pass, and the page was checked in headless Chrome at 320, 768, and 1280px, with no overflow and no text below 4.5:1 in either mode.
- Implemented [02-admin-dashboard-shell.md](./features/02-admin-dashboard-shell.md) (2026-11-05): lazy admin layout, sidebar with rail and off-canvas modes, topbar with page search, language, theme, and user menu, page header, and a placeholder page on every route. Initial bundle: 470.38 kB, with `ng-bootstrap` and CDK in the lazy chunk. `npm run build`, `ng test` (43 specs), and `icons:check` pass. The production build was driven in headless Chrome with real mouse, keyboard, and touch input at 320 to 1500px in both modes: no overflow, no text below 4.5:1, no console errors.
- Added the supplied logo (2026-11-05) to the sidebar, rail, small-screen topbar, and favicon, as a vector trace with a separate dark-mode color. See [ui-context.md → Branding](./ui-context.md#branding).
- Refined the shell (2026-11-06): one-click theme toggle, a shared dropdown style and animation, animated sidebar groups, and stronger surface separation through the light page and border tokens. Topbar search was removed.
- Moved the breadcrumb into the topbar, deleted the search dialog, and deleted all spec files (2026-11-06). This project no longer has automated tests or test tooling; see [ai-workflow-rules.md](./ai-workflow-rules.md#verification-requirements-before-completing-a-task).
- Moved the light neutrals to the 230° slate hue of dark mode (2026-11-06): shadows use `$border-color-dark`, and the page and border are `#f2f3f7` and `#cfd5e1`. The earlier values leaned purple and read as reddish. Dark shadows stay near-black.
- Implemented [03-localization.md](./features/03-localization.md) (2026-11-06): English, Russian, Tajik, and Uzbek (Cyrillic) through Transloco, Noto Sans for Cyrillic, language and theme saved per browser, and `npm run i18n:check` in `prebuild`. Initial bundle: 475.44 kB. Checked in headless Chrome in all four languages at 320, 768, and 1280px.
- Removed the temporary design reference page at `/design-system` (2026-11-09), by user decision: the platform needs no reference page or route for it. `/design-system` now redirects to the dashboard like any unknown URL, and design is reviewed in the shell and feature pages. The `i18n.mjs` exclusion for it was removed too.
- Reviewed the routing, initialization, and i18n architecture (2026-11-12, findings W1–W9), and implemented [04-application-foundation.md](./features/04-application-foundation.md): a lazy shared route above every interface for i18n, language loading, and titles; `Preferences` in the root, restored by an app initializer instead of a `canActivate` guard; translated tab titles; a shared Not Found page replacing the unknown-URL redirect; the admin interface moved from `core/layout/` to `admin/` as its own lazy chunk; and a feature-first, placeholder-second route pattern. Initial bundle: 474.09 kB (+1.73 kB). `npm run build` passes, and 17 of 18 checks pass in headless Chrome against the production build. The one failure is a known limit: the theme applies before any lazy chunk, but about 10 ms after the first paint. See [architecture.md → Routing and interfaces](./architecture.md#routing-and-interfaces).
- Reworked the topbar (2026-11-17): the breadcrumb moved back below the page title, the topbar logo was removed below `xl`, and a time-of-day greeting with the date fills the topbar from `xl`, with a one-time entrance animation. The new Russian, Tajik, and Uzbek greetings need a native speaker's check. Restyled the greeting icon the same day as one colored scene per time of day, and fixed its animation, which had never run: Angular scoped the keyframe names but not references inside `@media` (see `code-standards.md`). Removed a stray duplicate of `admin/navigation.ts` from `core/layout/`.
- Revised and implemented [01-design-system.md → Part B](./features/01-design-system.md#part-b--application-wide-ui-standards) (2026-12-02): application-wide standards for buttons, action loading, modals, toasts, forms, common states, tables, pagination, and create/edit flows.
  - Built in `shared/ui/`: `ConfirmDialog` (provided on the admin route), `Toasts` with `app-toast-host` in `AdminLayout`, `app-empty-state`, and `app-form-field`. Also `_table.scss`, `.btn-icon-sm`, `.avatar-lg`, five icons, and the `common` and `forms.errors` keys in all four languages.
  - Decided by the user: there is no global data grid, pagination component, or pagination service, because features own their tables. Feature tables use Bootstrap `.table` instead of `p-table`. Forms are typed Reactive Forms. `canDeactivate` is allowed for unsaved changes.
  - Initial bundle: 476.05 kB (+1.96 kB). `npm run build` passes. The pieces were checked in headless Chrome against the production build through a temporary page, since deleted: light and dark, 320 and 1280px, Russian at 320px, and no console errors.
  - The new Tajik and Uzbek text needs a native speaker's check.
  - Then the user approved the implementation, and decided that numbers and plurals use `Intl` only, with no Transloco plugins. The rules are in [code-standards.md → Localization](./code-standards.md#localization). The work is still uncommitted, at the user's request.
- Adopted a concise feature-spec format (2026-11-05): six sections, with permanent rules and evidence kept in the global context files. See [features/README.md](./features/README.md). Both current specs follow it.

## In progress

[05-library.md](./features/05-library.md), approved 2026-12-02, built in three slices.

- **Slice 1 is done** (2026-12-02): `/library` with grid and list views, the toolbar, sortable headers, pagination, URL state, every load, empty, and error state, 40 mock items, and the shared `Intl` helper in `core/i18n/intl-format.ts`.
- **Bundle:** initial 478.07 kB (+2.02 kB), with `library-routes` a lazy 31.36 kB.
- **Checked** in headless Chrome against the production build: URL state with reload, Back, deep links, and an out-of-range page; sorting in step between headers and select; search, filters, and Clear filters; the error state; Russian plurals for 0, 1, 2, and 40; Tajik fallbacks; light and dark; 320, 768, and 1280px with no overflow; and no console errors.
- **Not yet checked:** the empty-library state, because the mock always has 40 items. It becomes reachable once delete exists in slice 3.
- **Corrected B9:** `ngb-pagination`'s labels are compiled English, so features write Bootstrap pagination markup.
- **Mock quirk:** "Title A–Z" sorts with the browser's locale.
- **Slice 2 is done** (2026-12-02): the upload modal, opened by Upload, the empty state, or a drop anywhere on the page.
  - It covers drag-and-drop and the picker, the client checks (format, empty, 100 MB, 20 per batch), a title and category per file plus "Category for all", progress two at a time, Stop, partial failure with Retry, "Discard changes?" on every close path, and a plural toast.
  - The list reloads behind the modal through `LibraryService.version`.
  - Checked in headless Chrome with real `File` and `DragEvent` objects. The check found two bugs, both fixed: focus fell to `<body>` when the footer buttons swapped, which broke `Esc`, and disabled done rows showed a false length error.
  - `library-routes` is now 49.23 kB, mostly `@angular/forms`. The initial bundle is 478.62 kB.
  - `scripts/i18n.mjs` now skips `@let` declarations.
- **Slice 3 is done** (2026-12-02): row and card actions.
  - **Per item:** a download button and an overflow menu with Open, Edit details, Download, and Delete. Sample items have no file, so Open and Download are disabled, with a tooltip and a note in the menu.
  - **Edit** is a modal, and Delete uses `ConfirmDialog`.
  - **Selection and bulk actions were built, then removed** at review (2026-12-02): the user judged them overengineered. Every action now works on one item from its own menu. `CategoryDialog`, the toolbar's selection mode, `.table-select`, the `library.selection` and bulk delete keys, `common.apply`, and `ti-tag` are gone.
  - **Card height bug, fixed** (found at review): after a card's menu was opened and closed, every card in the row grew by the menu's height. ng-bootstrap's `container="body"` leaves an inline `position: static` on the closed menu, and the global dropdown style keeps closed menus laid out so they can fade. `_dropdown.scss` now forces closed menus to `position: absolute`, which fixes it for every feature.
  - **Checked** in headless Chrome against the production build. Open and Download were checked by intercepting `window.open` and the download link. Also checked: the empty-library state, reached by deleting all 40 items; Russian plurals; light and dark; 320 to 1280px; and no console errors.
  - **Bugs the check found, all fixed:**
    - A modal opened from the open dropdown lost `Esc` to the dropdown.
    - Closed menus, and the visually hidden "Actions" header label, widened the page at 320 and 768px.
    - Focus fell to `<body>` after a delete.
  - **Changes to shared code:** `ConfirmDialog.confirm()` now resolves after the modal has fully closed, and `.table-responsive` is a positioning context.
  - **Bundle:** `library-routes` is now 62.24 kB (15.6 kB compressed) after the removal. The initial bundle is 479.09 kB.
- **Shared list pieces extracted** (2026-12-02, user decision, after reviewing PrimeNG's table against the hand-written code):
  - `shared/ui/pagination/` (`app-pagination`, formerly `library-footer`), `shared/ui/sort-header/` (`th[appSortHeader]`, the sort cycle moved out of `library-table`), and `shared/list/list-params.ts` (the URL helpers `library-url.ts` now uses).
  - Library behavior is unchanged: the three check scripts give the same results as before. The `library-routes` chunk is 63.00 kB.
  - Future list pages reuse these pieces (`code-standards.md`).
- **Interface naming** (2026-12-03, user decision), ahead of the student interface:
  - The admin shell carries the `admin-` prefix: `admin-sidebar`, `admin-topbar`, `admin-page-header`, `admin-greeting`, `admin-placeholder-page`, `admin-navigation.ts`, and `admin-shell.mock.ts`, with classes such as `AdminSidebar` and selectors such as `app-admin-sidebar`. The off-canvas class is now `app-admin-sidebar-offcanvas`.
  - `features/` moved to `admin/features/`.
  - The `nav`, `shell`, and `actions` translation groups moved under `admin` in all four languages.
  - The shell files were moved with `git mv`, so their history follows them; the renames are staged.
  - Build and bundle are unchanged (initial 479.27 kB). The shell check and all four Library and focus checks give the same results as before.
- **PrimeNG as the list-page standard** (2026-12-03, user decision): the Library was rebuilt as the reference page.
  - **Setup:** `@primeuix/themes@1.2.5`, and `shared/primeng/` holding `providePrimeNgSetup()` (on the admin route) and `AppPreset` (Aura base plus seven component token modules, mapped to our CSS variables). `provideAnimationsAsync()` is in the root.
  - **Library:** the list view is `p-table` (lazy, sorted by `pSortableColumn`, rows tracked by id), paging is `p-paginator` with our range text, and the toolbar uses `p-iconfield` + `pInputText`, `p-select`, and `p-selectbutton`. `app-pagination` and `th[appSortHeader]` were deleted.
  - **Bundle:** initial 505.29 kB, with the budget raised to 525 kB by user decision. `admin-routes` 58.18 kB, `library-routes` 586.16 kB (103.9 kB transfer, up from 15.8 kB).
  - **Found and fixed during checks:**
    - The animations provider on the admin route stopped sorting and paging from updating the page, so it went back to the root.
    - Dark-mode select button was white, because Aura's surface scale runs the other way in dark mode.
    - A stray table scrollbar from closed action menus, which are now hidden outright.
    - Focus was lost after an edit, because `p-table` rebuilt the edited row; rows are now tracked by id.
  - **Checked** in headless Chrome against the production build with real clicks: every sort by mouse and keyboard, `aria-sort`, paging, rows per page, Back, deep links, filters with clear, search, no results, the error state, translated PrimeNG labels and option lists in all four languages, light and dark, 320 and 768px with no overflow, the upload, actions, focus, and shell checks, and no console errors.
- **Levels** (2026-12-04): wrote and implemented [06-levels.md](./features/06-levels.md) on branch `admin-language-levels`, the second PrimeNG list page, mirroring the Library.
  - `/levels` has search, sortable Order, Level, and Updated columns, a paginator (10/25/50), URL state, and every B7 state. One modal handles Add level and Edit, with a duplicate-code error on the field. Delete goes through `ConfirmDialog`. `LevelsService` is an in-memory mock seeded with six CEFR-shaped levels.
  - **Bundle:** initial 505.35 kB (+0.06 kB). `levels-routes` is a lazy 21.58 kB, because it shares the PrimeNG table chunk with the Library. No new dependencies or icons.
  - **Checked** in headless Chrome against the production build: sorting by mouse and keyboard with `aria-sort`, sort surviving a reload, search with the live count, no results, the error state, create with required and duplicate-code errors and the busy state, edit, "Discard changes?" on `Esc`, focus returning to the trigger, delete with focus on the card, paging with Back, stepping back from an emptied page, an out-of-range page, page size, and the empty state. Also all four languages, light and dark, and 320, 768, and 1280px with no overflow, plus the Russian dialog at 320px. No console errors.
  - The new Tajik and Uzbek text needs a native speaker's check.
  - **Review changes** (2026-12-04, user decisions): rows show Edit and Delete as two icon buttons with no overflow menu, now the B8 rule for any row with only those two actions. The new global `.btn-icon-danger` styles the Delete button. Level names are never translated; descriptions will be, by a method still to decide.
- **Themes** (2026-12-04): wrote [07-themes.md](./features/07-themes.md) on branch `admin-theme`.
  - **User decisions,** recorded in `product-overview.md` §5:
    - A title is required, and themes have no level.
    - Every theme needs approval, and Rejected themes can't be attached to students.
    - Delete needs a permission, and the AI prompt is in English.
    - Create and edit are full pages. The user accepted the remaining defaults, including the view page.
    - Categories are Topic and Grammar, as an interim (2026-12-04), not final.
  - **Slice 1 is done** (2026-12-05):
    - `/themes` lists themes with search, category and status filters, sortable Theme and Updated columns, a paginator, and URL state.
    - `themes/new` and `themes/:id/edit` are full-page forms.
    - `themes/:id` is a read-only view page. Delete works from the row and from the view page.
    - New and edited themes are Pending review (the edit rule is interim).
    - This builds B10's `canDeactivate`, as `unsavedChangesGuard` in the feature's `guards/`.
    - `ThemesService` is an in-memory mock with 21 sample themes.
  - **Bundle:** initial 505.69 kB (+0.34 kB). `themes-routes` is a lazy 35.03 kB. No new dependencies or icons.
  - **Checked** in headless Chrome against the production build, 136 checks:
    - Sorting by mouse and keyboard with `aria-sort`, both filters from the URL and by click, a filter surviving a reload, no results, the error state, paging with Back, and an out-of-range page.
    - Create with required errors, focus on the first invalid field, the busy state, and the toast. The new theme is Pending review.
    - "Discard changes?" on Cancel and on browser Back, and a clean form leaving without asking.
    - Editing an approved theme, with its review note, sending it back to Pending review.
    - The rejected note, delete from the view page and from a row (focus on the card), not-found for view and edit, and the empty state after deleting all 21.
    - All four languages, light and dark, and 320, 768, and 1280px on the list, form, and view pages, with no overflow and no raw keys. No console errors.
  - **Check-harness failures, not app bugs:** "Clear filters" was checked inside the mock's delay and passes when retried. The breadcrumbs were confirmed separately.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
  - **Next:** slice 2, mock AI generation. Remaining open questions are in [its Dependencies](./features/07-themes.md#dependencies).
- **Teacher Ratings** (2026-12-05): wrote [08-teacher-ratings.md](./features/08-teacher-ratings.md) on branch `admin-teacher-ratings`, revised and approved the same day with the user's decisions (recorded in `product-overview.md` §B.12). Admin-side review only: a teacher list with averages and a per-teacher page with a summary and each rating with its student, read-only, on an in-memory mock. Teachers see no ratings. Student feedback is the only source, with a `source` field left for administrative evaluations later. A student rates a lesson at most once (user, 2026-12-05).
  - **Built** (2026-12-05):
    - `/teacher-ratings` lists teachers with search, four sortable columns (unrated teachers sort last both ways), a paginator, and URL state.
    - `/teacher-ratings/:teacherId` shows the summary with a score distribution, then each rating with its student, score badge, comment, date, and an "Edited" date. It has a score filter, a with-comments filter, a sort select, a paginator, and URL state.
    - `TeacherRatingsService` is an in-memory mock: 15 teachers (two unrated), 40 students, and seeded ratings, at most one per student per lesson.
    - Shared change: `formatNumber` takes optional `Intl` options, and `formatDecimal` was added for averages, in `core/i18n/intl-format.ts`.
  - **Bundle:** initial 505.69 kB (unchanged). `teacher-ratings-routes` is a lazy 33.30 kB. No new dependencies, icons, or PrimeNG token modules.
  - **Checked** in headless Chrome against the production build, 63 checks:
    - Sorting by mouse and keyboard with `aria-sort`, search with the live count, no results and Clear search, the error state, paging with Back, and an out-of-range page.
    - The name link, the summary agreeing with the table, the score filter and with-comments filter by click, filters surviving a reload, both score sorts, no results with Clear filters, an unrated teacher, an unknown id, and dates without a time.
    - All four languages, light and dark, 320, 768, and 1280px on both pages, with no overflow, no raw keys, and no console errors.
  - **Check-harness failures, not app bugs** (each re-checked by hand): Clear search was read before the reload finished, and the score-5 filter was tried on a teacher with no 5s.
  - **Found and fixed:** at 1280px the two cards side by side cut off the feedback table's Date column, so they now stack below `xxl`.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
- **Description column** (2026-12-07, user decision): the Levels and Themes tables show the description in its own column after the name, clamped to two lines with the full text in a tooltip, instead of under the name. Recorded as a B8 rule. It reuses the `fields.description` keys, so there's no new text.
  - **Checked** in headless Chrome against the production build: both tables in all four languages at 320, 768, and 1280px, light and dark, with no overflow, no raw keys, and no console errors.
  - **Bundle:** initial unchanged at 505.69 kB.
- **Student Groups** (2026-12-07): wrote [09-groups.md](./features/09-groups.md) on branch `admin-student-group`, then revised it the same day with the user's decisions, recorded in `product-overview.md` §B.6. A group has a name and a description, exactly one teacher, and one level. A student can be in several groups. Students come from mock data for now. The remaining defaults and the two slices are approved.
  - **Slice 1 is done** (2026-12-07):
    - `/groups` lists groups with search, level and teacher filters, sortable Group, Level (by level order), Students, and Updated columns, a paginator, and URL state.
    - `groups/:id` is a read-only page with the details and the members.
    - Delete works from the row and from the group's page. Its message gives the member count, with plurals, and says the students stay.
    - `GroupsService` is an in-memory mock with 14 groups, 15 teachers, 60 students, and the six levels copied from the Levels seed with the same ids.
    - Create group, Edit, and the empty states' actions come with slice 2, so no button leads to a missing page. For the same reason, `admin.actions.createGroup` and the `groups` mock page action were removed, because the i18n check rejects unused keys. Slice 2 adds the key back: "Create group", "Создать группу", "Эҷоди гурӯҳ", "Гуруҳ яратиш".
    - `groups` has its own `initials()` helper, the same as Teacher Ratings'. Move it to `shared/` if a third feature needs it.
  - **Bundle:** initial unchanged at 505.69 kB. `groups-routes` is a lazy 27.25 kB. No new dependencies, icons, or PrimeNG token modules.
  - **Checked** in headless Chrome against the production build, 41 checks:
    - Sorting by mouse and keyboard with `aria-sort`, and sort surviving a reload.
    - Search with the live count, both filters from the URL and by click, an unknown id matching nothing, and Clear filters.
    - The error state, paging with Back, and an out-of-range page.
    - The view page: details, the member count and list, line breaks kept, an empty group, no description, and an unknown id.
    - Delete from the view page and from a row, with focus on the card, and the empty state after deleting every group.
    - Russian plurals.
    - All four languages, light and dark, at 320, 768, and 1280px on both pages, with no overflow, no raw keys, and no console errors.
  - **Check-harness failure, not an app bug:** a mouse click on the paginator's Next button fell outside the emulated viewport. A DOM click pages correctly.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
  - **Slice 2 is done** (2026-12-08):
    - `groups/new` and `groups/:id/edit` are full-page forms with two cards:
      - **Details:** Name, Level, and Teacher, all required, and an optional Description.
      - **Students:** an **Add students** button and the member list, where Remove takes effect on Save.
    - A duplicate name shows its error on the Name field. If the options or the group fail to load, the form shows the error state with **Try again**.
    - **Student picker:** a modal with name search, up to 20 results, and a "Showing 20 of *N*" line. Ticked students stay ticked across searches, and students already in the form are left out. `Esc` or Cancel with a selection asks "Discard changes?".
    - Create group is in the header and the empty state, Edit is on each row and on the group's page, and an empty group's **Add students** goes to its edit page. `admin.actions.createGroup` is back in all four languages.
    - `unsavedChangesGuard` moved to `shared/guards/`, with `git mv`, and Themes imports it from there.
    - `GroupsService` gained `create`, `update`, and `searchStudents`. `filterOptions` became `options`, because the form uses it too.
    - **Fixed in the service:** a rejected duplicate name no longer uses up a group id.
  - **Bundle:** initial unchanged at 505.69 kB. `groups-routes` is 47.05 kB (12.2 kB transferred), up from 27.25 kB, mostly `@angular/forms`. No new dependencies, icons, or PrimeNG token modules.
  - **Checked** in headless Chrome against the production build, 38 slice 2 checks, plus the 41 slice 1 checks again:
    - Create from the header, required errors with focus on Name, the duplicate name, and the busy state. Saving goes to the group's page with a toast and the chosen students.
    - The picker: its limit line, search, selections kept across searches, students already added left out, `Esc` asking only with a selection, and its error and no-results states.
    - Remove, with no dialog and focus moving on.
    - Edit: prefilled, saving a new level and an added student, and a member-list change alone counting as unsaved.
    - "Discard changes?" on Cancel and on Back, keep editing, and a clean form leaving without asking.
    - Row Edit, an unknown id, and an empty group's Add students.
    - Themes still asks after the guard moved.
    - The form and the open picker in all four languages, light and dark, and 320, 768, and 1280px, with no overflow and no raw keys. Russian plurals, and no console errors.
  - **Check-harness failures, not app bugs:**
    - Bootstrap's smooth scrolling moved buttons after the script measured them. Fixed with an instant scroll in the script.
    - The page reload in `go()` resets the in-memory mock.
    - Dialogs were read before their content had rendered.
    - A success toast covered the Cancel button and caught the next click.
    - The flows that failed intermittently were each repeated ten times by themselves and worked every time: focus after a duplicate name, saving, and Cancel on a clean form.
    - Final runs on 2026-12-09: 41/41 and 38/38.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
  - **Review changes** (2026-12-09, user requests):
    - **The table no longer scrolls sideways.** It overflowed at every width below 1920px, by 300px at 1280. The fixed widths and forced single lines are gone, and columns appear by breakpoint:
      - Below `md`: Group and Actions only, with the level badge, teacher, and "14 students" under the name.
      - From `md`: Level and Students.
      - From `lg`: Teacher.
      - From `xxl`: Description and Updated.
      - Measured with zero overflow at 16 widths from 320 to 1920px, in all four languages.
      - Recorded in 09-groups.md, and as a Groups exception in B8.
    - **The group page was redesigned:**
      - A full-width summary card with Level, Teacher, and Students stat tiles.
      - An About card with the description and the updated date.
      - A Students card with the count in a pill and members as bordered chips.
      - Member avatars keep one soft tone per student, the same in the edit form.
      - New keys: `groups.view.about` and `groups.view.summary`.
    - **Lighter page background:** light-mode `$body-bg` went from `#f2f3f7`, which read as silver, to `#f7f8fa`. Form controls inside cards follow it, which removes the second "silver". Contrast on the page improves: muted text 4.92:1, up from 4.71. Recorded in ui-context.md. Dark mode is unchanged.
    - **Bundle:** initial unchanged at 505.69 kB. `groups-routes` is 49.90 kB.
    - **Checked:** both suites again, 41/41 and 38/38, plus screenshots of the list at 375, 1280, and 1440px and the group page at 375 and 1440px, in light and dark.
- **No sideways scroll on every list page** (2026-12-09, user decision): horizontal scroll hurt the experience on laptops and phones, so the Groups approach is now the B8 rule for all list tables. Library, Levels, Themes, and both Teacher Ratings tables were rebuilt:
  - Before, they overflowed by up to 540px at 320px wide (Themes), and Themes still overflowed by 76px at 1200px (106px in Russian).
  - Fixed minimum widths and forced single lines are gone; names, titles, and file names wrap.
  - Columns appear by breakpoint, and what a hidden column holds moves under the name. Each spec (05–08) lists the breakpoints.
  - Descriptions keep their own column (the 2026-12-07 rule) and hide where they'd be squeezed: Levels from `md`, Themes from `xxl`.
  - Below `md`, table headers may wrap, so long Russian and Tajik headers fit (`_table.scss`).
  - Teacher Ratings shows "19 ratings" under the name below `sm`, with the existing `feedback.resultCount*` keys. No new text.
  - **Trade-off:** where a sortable header hides and the page has no Sort select (Levels' Order and Updated, Themes' Updated, Teacher Ratings' Ratings), that sort needs a wider screen.
  - **Checked:** six list tables (Groups included) at 11 widths from 320 to 1920px in all four languages, 264 cases, all with zero overflow; screenshots at 375 and 1280px; `npm run build`. Groups suites still 41/41 and 38/38. Initial bundle 505.78 kB (+0.09).
- **AI Dashboard** (2026-12-09), on branch `admin-ai-dashboard`, spec [10-ai-dashboard.md](./features/10-ai-dashboard.md):
  - **First version, replaced the same day.** It treated "modules" as platform features with abstract plans and statuses. The user reviewed it and corrected it: the AI models are the modules (Opus, Fable, Sonnet), and staff choose between them. The module list, panel, plans, and `?module=` URL state are gone.
  - **Decisions** (user, 2026-12-09, recorded in `product-overview.md` §B.11):
    - Models: Claude Fable 5.2, Opus 5.5, Sonnet 5.5, and Haiku 5.5.
    - The dashboard sets a default model per AI feature (task generation, theme generation). The person generating can override it for one generation.
    - No plans. A short description per model, with no prices.
    - Text is frontend keys for now, and everyone can view the dashboard and change defaults.
  - **Built:**
    - `/ai-dashboard` has two cards:
      - **Default models:** one row per feature with a model select that saves at once, with a busy state, a toast, and a revert on failure.
      - **AI models:** the four models with descriptions and "Default for …" badges.
    - Generate a theme opens `/themes/new`. Task generation shows a note until Tasks exists.
    - `AiDashboardService` is an in-memory mock, with review-only switches `?mock=fail`, `?mock=empty`, and `?mock=save-fail`.
    - [07-themes.md](./features/07-themes.md) slice 2 now includes a per-generation Model select that starts at the default.
  - **Bundle:** initial 505.86 kB (+0.08 kB). `ai-dashboard-routes` is a lazy 9.17 kB. No new dependencies or icons.
  - **Checked** in headless Chrome against the production build, 28 checks:
    - Features, models, and badges; no prices.
    - Changing a default by mouse and keyboard, with the busy state, toast, and badges moving; the failure toast and revert.
    - Both launch cases, and the error, retry, and empty states.
    - All four languages, light and dark, at 320, 768, 1280, and 1600px with no overflow and no raw keys. No console errors.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
  - **Next:** the per-generation Model select arrives with Themes slice 2 and Tasks. The defaults then move to a service those forms can reach.
- **Students** (2026-12-09): wrote [11-students.md](./features/11-students.md) on branch `admin-studends`. The user accepted every recommendation (D1–D6) and both slices the same day. The decisions are recorded in `product-overview.md` §B.3 and §B.6:
  - A student has a required name and an optional, unique email.
  - Delete is permanent, with no status.
  - Teachers and levels come only through groups.
  - Membership can be edited from both the group and the student forms.
  - The Students mock reads Groups' seed function.
  - Deleting a student removes only their memberships.
  - **Slice 1 is done** (2026-12-09):
    - `/users/students` lists students with search on name and email, and group (with "Not in a group"), level, and teacher filters. Group, Groups, and Added sort from the column headers. It has a paginator and URL state, and columns appear by breakpoint (B8).
    - `users/students/:id` is the read-only profile: summary tiles, details, and the student's groups linking to their group pages.
    - Delete works from the row and the profile. Its message gives the group count, with plurals.
    - `StudentsService` is an in-memory mock built from Groups' `createMockData()`: 60 students, 4 in no group, and every sixth without an email.
    - Add student, Edit, and the empty state's action come with slice 2. `admin.actions.addStudent` was removed until then, as Groups did; its translations are recorded in the spec.
  - **Changes outside the feature:**
    - `initials()` and `avatarTone()` moved to `shared/ui/avatar/avatar.ts`, and Groups and Teacher Ratings import them from there.
    - Group page members now link to the student profile (D4), and 09-groups.md was updated to match.
  - **Bundle:** initial 505.87 kB (+0.01 kB). `students-routes` is a lazy 31.75 kB. No new dependencies, icons, or PrimeNG token modules.
  - **Checked** in headless Chrome against the production build, 59/59:
    - Header sort by mouse and keyboard with `aria-sort`, and sort surviving a reload.
    - Search on name and on email, and the live count.
    - Every filter, from the URL and by click, an unknown id, and Clear filters.
    - The error state, paging with Back, and an out-of-range page.
    - The profile matching the list, group links, and members on the group page linking back.
    - The no-groups and no-email states, and an unknown id.
    - Delete from a row (focus on the card) and from the profile, and Russian plurals.
    - The empty state after deleting all 60.
    - 168 layout cases with zero document or table overflow and no raw keys: four languages, light and dark, seven widths from 320 to 1920px, and the list plus two profiles.
    - No console errors. Groups and Teacher Ratings still render their avatars after the move.
  - **Known limit:** in Russian at 375px, the profile's four-level breadcrumb (Dashboard › Users › Students › Student) truncates every crumb. This is the shell's existing truncation, and the page title shows the name.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
  - **Slice 2 is done** (2026-12-09):
    - `users/students/new` and `users/students/:id/edit` are full-page forms with two cards:
      - **Details:** Name (required) and Email (optional, unique).
      - **Groups:** **Add to groups** and the chosen groups, each with its level and teacher. Remove takes effect on Save.
    - A duplicate email (ignoring case) shows its error on the Email field. A cleared email saves as "No email".
    - **Group picker:** a modal with name search, up to 20 results, and the "Showing 20 of *N*" line. Ticked groups stay ticked across searches, and groups already in the form are left out. `Esc` or Cancel with a selection asks "Discard changes?".
    - **Entry points:** Add student is in the header and the empty state, Edit is on each row and on the profile, and the profile's "Not in any group" state offers **Add to groups**. `admin.actions.addStudent` is back in all four languages.
    - `StudentsService` gained `create`, `update`, and `searchGroups`. Saving sets the student's memberships in the Students mock only (D5). A rejected email doesn't use up an id.
  - **Bundle:** initial unchanged at 505.87 kB. `students-routes` is 51.08 kB (12.09 kB transferred), up from 31.75 kB, mostly `@angular/forms`. No new dependencies, icons, or PrimeNG token modules.
  - **Checked** in headless Chrome against the production build, 58 slice 2 checks, plus the 59 slice 1 checks again:
    - Required name and invalid email errors with focus on the first invalid field, a duplicate email in another case, and the busy state.
    - Create with groups and without email or groups. Saving goes to the profile with a toast, and the list and group filter reflect it.
    - The picker: search, selections kept across searches, groups already added left out, `Esc` asking only with a selection, Keep editing, and its error and no-results states.
    - Edit: prefilled, keeping its own email, changing the name, removing a group with focus moving on, adding a group, and the levels following. Clearing the email saves.
    - "Discard changes?" on Cancel and Back after a group-only change; Keep editing and Discard; a clean form leaving without asking.
    - Row Edit, an unknown id, and Groups still asking after the shared guard.
    - The form and the open picker in all four languages, light and dark, at 320, 768, and 1280px, with no overflow and no raw keys. Russian plurals, and no console errors.
    - Screenshots of the form and the picker at 1440px (light and dark) and 375px (Russian).
  - **Not checked:** the picker's "Showing 20 of *N*" line, because the mock has only 14 groups.
  - **Stale-id fix** (2026-12-11, approved by the user): the theme, group, and student view pages and their three forms read their id once, so moving straight from one item to another of the same kind kept showing the first. No link in the app does this today; a script's in-app navigation found it.
    - All six pages now take the id as a signal from `paramMap`, reload when it changes, and ignore replies to an older request. The form's Back and Cancel links follow the current id.
    - **Bundle:** initial unchanged at 505.87 kB. `students-routes` 51.46 kB, `groups-routes` 47.34 kB, `themes-routes` 36.23 kB.
    - **Checked** in headless Chrome with 37 checks across Themes, Groups, and Students:
      - view → view, view → unknown id → view, and Back between two items;
      - edit → edit, with Cancel following the new id;
      - a dirty edit → edit asking "Discard changes?" and then loading the other item clean;
      - saving after the switch updating only the item shown.
    - The slice 1 (59) and slice 2 (58) suites pass again. Two slice 2 checks were timing races in the script, not app bugs; they now wait for loading to finish.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
- **Teachers** (2026-12-11): wrote [12-teachers.md](./features/12-teachers.md) on branch `admin-teachers`. The user accepted every recommendation (D1–D8) and both slices the same day. The decisions are recorded in `product-overview.md` §B.3:
  - A teacher has a required name and a required, unique email.
  - Delete is permanent, with no status, and blocked while the teacher leads a group.
  - Levels and students come only through groups. No specializations.
  - Assigning a group in the teacher form moves it from its current teacher.
  - The list and profile show the rating summary and link to Teacher Ratings.
  - The mock reads Groups' and Teacher Ratings' seeds.
  - **Slice 1 is done** (2026-12-11):
    - `/users/teachers` lists teachers with search on name and email, a level filter, and an All / Without groups select button. Teacher, Groups, Students, Rating (unrated last both ways), and Added sort from the headers. It has a paginator and URL state, and columns appear by breakpoint (B8).
    - `users/teachers/:id` is the read-only profile: four summary tiles (Groups, Students, Levels, Rating with **View feedback**), details, and the teacher's groups linking to their group pages. The tiles sit in one, two, or four columns, with the rules drawn by a 1px grid gap.
    - Delete works from the row and the profile. A teacher who leads groups gets an alert through `ConfirmDialog.alert()` instead, with plurals, and the service refuses it too.
    - `TeachersService` is an in-memory mock built from Groups' `createMockData()` and Teacher Ratings' `createMockData()`: 15 teachers, two with no groups and no ratings (Felix Turner, Nora Sullivan).
    - Add teacher, Edit, and Assign groups come with slice 2. `admin.actions.addTeacher` and the `users/teachers` page action were removed until then, as Groups and Students did. The translations are in the spec.
  - **Bundle:** initial unchanged at 505.87 kB. `teachers-routes` is a lazy 32.85 kB. No new dependencies, icons, or PrimeNG token modules.
  - **Checked** in headless Chrome against the production build, 66/66:
    - Header sort by mouse and keyboard with `aria-sort`, sort surviving a reload, and unrated teachers last in both Rating sorts.
    - Search on name and on email, and the live count.
    - Both filters from the URL and by click, an unknown level id, and Clear filters.
    - The error state, paging with Back, and an out-of-range page.
    - The profile matching the list, the rating matching Teacher Ratings, View feedback and the group links, the no-groups and no-ratings states, and an unknown id.
    - The delete-blocked alert from a row and the profile, with nothing deleted; delete from a row (focus on the card) and from the profile.
    - Russian plurals.
    - 168 layout cases with zero document or table overflow and no raw keys: four languages, light and dark, seven widths from 320 to 1920px, the list plus two profiles.
    - No console errors. Screenshots at 1440px (light and dark) and 375px (Russian).
  - **Not checked:** the empty list state. Only the two teachers without groups can be deleted, so the mock can't reach it.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
  - **Slice 2 is done** (2026-12-11):
    - `users/teachers/new` and `users/teachers/:id/edit` are full-page forms with two cards:
      - **Details:** Name and Email, both required. A duplicate email (ignoring case) shows its error on the Email field.
      - **Groups:** **Assign groups** and the teacher's groups, each with its level and student count. A group assigned in this form shows "Moves from *teacher*" and a **Don't assign** button. Groups the teacher already leads have no remove button, because a group can't be left without a teacher.
    - **Save** asks "Reassign *N* groups?" (**Reassign and save**) when groups would move from other teachers. Cancel keeps the form.
    - **Group picker:** a modal with name search, up to 20 results with each group's current teacher, and the "Showing 20 of *N*" line. Ticked groups stay ticked across searches, and groups already in the form are left out. `Esc` or Cancel with a selection asks "Discard changes?".
    - **Entry points:** Add teacher in the header and the empty state, Edit on each row and on the profile, and **Assign groups** in the profile's no-groups state. `admin.actions.addTeacher` is back in all four languages.
    - `TeachersService` gained `create`, `update`, and `searchGroups`. Saving moves the listed groups to the teacher and never takes a group away from them. A rejected email doesn't use up an id. Changes stay in the Teachers mock (D6).
  - **Bundle:** initial unchanged at 505.87 kB. `teachers-routes` is 54.03 kB (12.73 kB transferred), up from 32.85 kB, mostly `@angular/forms`. No new dependencies, icons, or PrimeNG token modules.
  - **Checked** in headless Chrome against the production build, 56 slice 2 checks, plus the 66 slice 1 checks again (four of them updated for the new Add teacher, Edit, and Assign groups buttons):
    - Required errors with focus on Name, an invalid email, a duplicate email in another case, and the busy state.
    - Create without groups: no reassign question, the profile, and a toast.
    - The picker: every group with its teacher, search, selections kept across searches, groups already added left out, no results, the error state, `Esc` asking only with a selection, Keep editing, and Discard.
    - Don't assign with focus moving on; the reassign question with its count and the teacher's name; Cancel keeping the form; saving; the profile and list reflecting the move (Amelia Hart down to one group).
    - A held group with no remove button; a clean form leaving without asking; "Discard changes?" on Cancel and Back, and after a group-only change.
    - An unknown id, the no-groups Assign groups action, and edit → edit loading the other teacher.
    - Russian plurals in the picker and the reassign question.
    - The form and the open picker in all four languages, light and dark, at 320, 768, and 1280px: 48 cases with no overflow and no raw keys. No console errors.
    - Screenshots of the form and picker at 1440px (light and dark) and 375px (Russian).
  - **Not checked:** the picker's "Showing 20 of *N*" line, because the mock has only 14 groups.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
- **Dashboard** (2026-12-14), on branch `admin-dashboard`: wrote [13-dashboard.md](./features/13-dashboard.md). The user accepted every recommendation (D1–D8) and the three slices the same day; recorded in `product-overview.md` §B.1.
  - **Decisions:** widgets follow module access, with no dashboard permissions; the needs-attention list is themes in Pending review, oldest first; no Recent uploads; Latest feedback without student names, never for teachers; load on each visit plus manual Refresh; five quick actions, the library one only opening `/library`; no charts.
  - **Slice 1 is done** (2026-12-14):
    - `/dashboard` replaces its placeholder, with a **Refresh** action in the header.
    - **Overview tiles:** Students, Teachers, Groups, and Awaiting review, each label linking to its page and each secondary line to the page filtered (`?group=none`, `?groups=none`, `/themes`).
    - **Awaiting review:** up to five Pending review themes, oldest first, with the total, View all, and links to each theme.
    - **Quick actions:** Create group, Add student, Add teacher, Create theme, and Open the library.
    - Each data widget loads, fails, and retries on its own; Refresh dims and reloads both and announces "Dashboard updated".
    - `DashboardService` is an in-memory mock reading Groups' `createMockData()` and `createMockThemes()`, with review-only switches `?mock=fail`, `?mock=fail-overview`, `?mock=fail-review`, and `?mock=empty`.
  - **Bundle:** initial unchanged at 505.87 kB. `dashboard-routes` is a lazy 13.20 kB (3.70 kB transferred). No new dependencies or icons.
  - **Checked** in headless Chrome against the production build, 40/40:
    - Every tile figure matches its module page's own count (60 students, 4 in no group, 15 teachers, 2 without groups, 14 groups, 6 awaiting review, 21 themes), and the review list matches Themes sorted oldest first.
    - Every link by href, and four by click, with no placeholder reached.
    - Refresh: busy button, dimmed content, the announcement, and restoring.
    - Each widget's error alone, Try again reloading only that widget, both failing, and the empty state with zero lines unlinked.
    - 48 layout cases: four languages, light and dark, at 320, 375, 768, 1024, 1280, and 1600px, with no overflow and no raw keys. No console errors.
  - **Found and fixed:** the card headers stretched in `h-100` cards and pushed the lists down, from Bootstrap's `.card-body { flex: 1 1 auto }`.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
  - **Slice 2 is done** (2026-12-14):
    - **Groups by level:** one row per level with groups, in level order, with "3 groups · 27 students" (plural keys) and a Bootstrap progress bar for the level's share of students in groups. Each row opens `/groups?level=<id>`. The empty state offers Create group.
    - **AI generation:** each AI feature with "Default model: …", read-only, and Manage models to `/ai-dashboard`.
    - Both load, fail, and retry on their own, and Refresh reloads all four data widgets. New switches `?mock=fail-levels` and `?mock=fail-ai`.
    - The mock also reads the AI Dashboard's `createMockFeatures()` and `mockModels`.
    - No `text-heading` utility or progress-height token exists, so the level name is plain `fw-medium` and the bar keeps Bootstrap's default height. No new design values.
  - **Bundle:** initial unchanged at 505.87 kB. `dashboard-routes` is 21.61 kB (4.89 kB transferred), up from 13.20 kB. The AI Dashboard's mock now sits in a chunk both features share, so `ai-dashboard-routes` went down from 9.17 to 7.91 kB. No new dependencies or icons.
  - **Checked** in headless Chrome against the production build, 58/58 (slice 1's 40 again, plus 18):
    - Six level rows in level order, matching "Levels in use", with group counts adding up to the Groups tile.
    - A1, A2, and B1 match the Groups list's level filter (groups) and the Students list's level filter (students): 3/27, 3/21, 3/35.
    - A row click opens Groups filtered; View all.
    - Both AI rows match the selects on `/ai-dashboard`; Manage models.
    - Each new widget failing alone, all four failing together, both empty states, and Refresh dimming and announcing after all four.
    - 48 layout cases in four languages, light and dark, from 320 to 1600px, with no overflow, no raw keys, and no console errors. Screenshots in English, Russian (plurals such as "21 студент"), and Tajik at 375px.
  - **Check-script fixes, not app bugs:** text read with `textContent` joined two stacked spans, and a slice 1 check counted error states before slice 2 added two more widgets.
  - The new Russian, Tajik, and Uzbek text needs a native speaker's check. The plural wording is copied from the Teachers profile keys.
  - **Slice 3 is done** (2026-12-14):
    - **Latest feedback:** the five newest ratings: the teacher's name linking to `/teacher-ratings/:teacherId`, the score badge (Teacher Ratings' `scoreTone`), a one-line comment ("No comment" when empty), and the date. In Teacher Ratings' Newest order.
    - **No student names:** the mock drops the student, and `FeedbackItem` has no student field. Hiding the widget from teachers waits on roles and permission keys (D1).
    - The mock also reads Teacher Ratings' `createMockData()`. New switch `?mock=fail-feedback`.
    - **Bundle:** initial unchanged at 505.87 kB, `dashboard-routes` 26.10 kB. **Checked** in headless Chrome, 77/77, with every row matching its teacher's page.
  - **Visual refresh, slice A is done** (2026-12-16). The user found the page understyled and static, and approved a plan in two slices (D9–D12 in the spec):
    - **Highlights carousel:** up to three slides on a primary gradient card (themes awaiting review, people without a group, average student rating), changing every 7 seconds. It holds on hover, on keyboard focus, and with Pause, and starts paused under `prefers-reduced-motion`. New switch `?mock=fail-highlights`.
    - **Tiles:** 2×2 beside the carousel from `xl`, larger icons and numbers, a count-up on the first load, and the whole tile clickable.
    - **Quick actions:** a full-width strip of five icon links. Awaiting review now sits beside Latest feedback.
    - **New design values:** `$app-highlight-*`, `$app-lift`, and the `.card-lift` primitive, in [ui-context.md](./ui-context.md). White on the gradient is 4.57:1 at its lightest. Two new icons, `ti-player-pause` and `ti-player-play`.
    - **`NgbCarousel` was tried and dropped:** the `i18n` markers in its template took the initial bundle to 525.54 kB, over budget. The carousel is our own: one signal, a timer, and CSS.
    - **Bundle:** initial 506.18 kB (+0.31 kB), `dashboard-routes` 36.38 kB (7.76 kB transferred). No new dependencies.
    - **Checked** in headless Chrome against the production build, 94/94: all earlier checks, the carousel's timing, controls, and holds, reduced motion, the states, and 48 layout cases. Screenshots in all four languages, light and dark.
    - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
  - **Visual refresh, slice B is done** (2026-12-16), so the refresh is complete:
    - **Theme status:** a new SVG ring (57% approved) with linked counts, above AI generation, which fills the blank space there.
    - **Student feedback** replaces Latest feedback: the average, ratings per calendar week for eight weeks, and the three newest ratings with a comment. `latest-feedback/` is now `student-feedback/`.
    - **Groups by level:** slim bars in one color per level, filling once. **Awaiting review:** category icons and a "6 days" badge.
    - New switch `?mock=fail-themes`. New tokens `$app-progress-height-sm`, `$app-ring-*`, and `$app-chart-*`. No new icons or dependencies.
    - **Bundle:** initial 506.25 kB, `dashboard-routes` 46.96 kB (9.81 kB transferred).
    - **Checked** in headless Chrome against the production build, 102/102. The ring matches the Themes filters, and the weekly counts match all 293 ratings on the 15 teachers' pages.
    - The new Russian, Tajik, and Uzbek text needs a native speaker's check.
  - **Next:** a review of the whole Dashboard, then commit. Still open: the role matrix (D1) and the backend shape (D8).
- **Next:** review the Library and Levels, confirm the Levels data model, then commit. The open questions in [05-library.md](./features/05-library.md#dependencies) still have interim answers.

The design-system Part B changes are approved. Everything is uncommitted.

[14-roles.md](./features/14-roles.md), written, approved (D1–D8), and built in one slice on 2026-12-16.

- **Built:** the Roles menu entry, `/roles` (list, search, type filter), `/roles/:id`, the create and edit dialog, and delete with its in-use block. No permissions and no role assignment. §B.2 and `product-scope.md` now put roles management in the current phase.
- **Bundle:** initial 506.30 kB, with `roles-routes` a lazy 28.07 kB.
- **Checked** in headless Chrome against the production build: every flow and state, focus, URL state and Back, and no overflow or console errors in four languages, light and dark, at 320, 768, and 1280px. The check found the type filter too wide at 320px as three buttons, so it became a select.
- **Restyled** the details page the same day, after the user found it poorly styled: stat tiles and an About card, as on the group page.
- **Not checked:** the menu entry in the rail and off-canvas sidebars, and the "outdated count" delete refusal, which the mock can't produce.
- **Next:** the user's review, then commit. Tajik and Uzbek text needs a native speaker.

[15-permissions.md](./features/15-permissions.md), written and approved (D1–D10) on 2026-12-16. **All four slices are built.**

- **Built:** `/permissions` (list by module, search, module and action filters), details, create, edit, and delete; the catalogue and `PermissionsService` in `admin/access/`; the Roles & permissions menu group; and sidebar links added with a permission.
- **Moved:** `RolesService` is provided on the admin route, because permissions list roles too.
- **Bundle:** initial 506.31 kB, with `permissions-routes` a lazy 46 kB.
- **Checked** in headless Chrome against the production build: every flow above, URL state, focus, the discard prompt, the link's label in each language, and no overflow or console errors in four languages, light and dark, at 320, 768, and 1280px.
- **Not checked:** the refusals that only another user's change could cause (target, link, or role taken meanwhile).
- **Slice 2** (2026-12-16): the Permissions card on `/roles/:id` and the editor at `/roles/:id/permissions`, with the page-and-action rule, locked roles, the own-role prompt, and the last-manager refusal. `roles-routes` is a lazy 41.5 kB. Checked the same way, and slice 1's checks still pass.
- **Not checked in slice 2:** the card's own error state, which the mock can't produce.
- **Slice 3** (2026-12-16): the `Access` service and `requireAccess()` guard in `admin/access/`; a sidebar that shows only what the mock user's role may open; guards on every admin page and form; `/` leading to the first page the user may open; and the shared Access Denied page. Initial bundle still 506.31 kB. Checked in headless Chrome against the production build, including the rail and off-canvas sidebars, and the slice 1 and 2 checks pass again.
- **Deferred in slice 3:** loading access before the guards, with its error state. The in-memory mock has nothing to load; it comes with Authentication.
- **To note:** a permission created without ticking Administrator now hides its page from the mock user, as intended. A reload resets the mock.
- **Easier to find** (2026-12-17): the user couldn't find role assignment, so Roles rows got a key icon and the role page an Edit permissions header button, both opening `/roles/:id/permissions`. Three row icons on Roles is a recorded exception in 01-design-system.md. Checked in headless Chrome, and the slice 1–3 checks pass again.
- **Slice 4** (2026-12-17): every create, edit, delete, upload, and download control, cross-module link, breadcrumb, Dashboard widget, and quick action follows the mock user's permissions (details in the spec). `Access.canOpen(route)` was added for links built from data. Initial bundle 506.22 kB. Checked in headless Chrome: 85 slice 4 checks, and the slice 1–3 and Roles entry-point suites again (one slice 3 check now expects the hidden Create button).
- **To note:** the mock's Administrator lacks the sample "Download materials" permission, so Library's Open and Download are hidden for the mock user. Groups Delete, Levels Delete, AI Dashboard's Change defaults, and My Profile have no permission yet, so they stay open to everyone (D9) until one is created.
- **Open:** whether the pickers in the group, student, and teacher forms need their own rule, since they list students or groups to anyone who may edit.
- **Pagination** (2026-12-17): the user asked for `/permissions` to be paginated, because the list can grow; this reverses D8 for Permissions only. The list still loads whole and searches in the browser, and pages there: 10, 25, or 50 rows, with `page` and `size` in the URL. Checked in headless Chrome (39 checks), and the earlier suites pass again; slice 1's checks now open the list with `size=50`.
- **Next:** the user's review, then commit. Tajik and Uzbek text needs a native speaker.

## Next steps

1. Write `05-library.md`, the first consumer of the Part B standards, and build it, including the shared `Intl` number and plural helper.
3. Review the shell and confirm the assumptions listed below.
4. Have native speakers review `tg.json` and `uz-Cyrl.json`.
5. Build every new list page on PrimeNG, following the Library and [code-standards.md](./code-standards.md#angular-specific-development-conventions).

## Open questions

Carried from `product-overview.md` (not re-resolved here, just indexed):
- Student authentication method; student self-registration vs. admin-created.
- Password reset flow for all user types.
- Activation-code workflow/expiration rules.
- Whether Users/Agents, Teachers, Students share one underlying `User` model.
- Theme/task approval workflow and responsible roles; task-uniqueness definition.
- Preference (language/theme) account-vs-device scoping. Interim: saved per browser.
- AI Dashboard model-provider configuration/permissions/content.
- Which staff roles see teacher ratings (scale, rules, and visibility decided 2026-12-05).
- Attendance workflow/statuses.
- Whether Progress/Teacher-Performance tracking ships at all.
- Accounting and full Lessons workflow — blocked on the missing `functional_requirement_education_platform.pdf`.

New, from this phase's work:
- State-management approach (plain Signals+services vs. a store library) — unresolved, nothing installed.
- Formal success criteria for the product (see `project-overview.md`) have not been defined.

New, from the admin dashboard shell. An interim keeps the build moving and isn't a decision. "System" theme is in [ui-context.md → Open items](./ui-context.md#open-items).

| Question | Why it matters | Interim |
|---|---|---|
| Should topbar search return, and what should it cover? | Removed and deleted on 2026-11-06. Entity search would need a backend and permission filtering. | No search |
| Do list pages keep actions in the page header, or in the table toolbar as Vuexy does? | Decides the pattern for every list page. | Page header |
| Which roles see which menu items and actions, and what are the permission keys? | Only the §B.3, §B.6, §B.9, and §B.12 constraints are defined. | Mock user sees everything |
| Should Lessons have a menu entry? | Attendance (§B.13) happens "after a lesson starts", but Lessons is blocked on the missing PDF. | No Lessons entry; Attendance is a placeholder |
| Do we want a footer, and what goes in it? | Vuexy's holds only vendor links; ours has no defined content. | No footer |
| What are "top management" in the role model, and how do Admin, Main admin, and Administrator differ? | §A, §B.3, and §B.12 use the term, but the §B.2 role list doesn't. Role labels and menu filtering depend on it. | Mock role "Administrator" |
| Should sidebar collapse persist across reloads? | It isn't listed under Preferences. Vuexy saves it to `localStorage`, on desktop only. | Not persisted |

New, from the Library spec ([05-library.md → Dependencies](./features/05-library.md#dependencies)):

| Question | Why it matters | Interim |
|---|---|---|
| What are the Library categories, who manages them, and do they relate to levels, themes, or subjects? | Filters, upload, and editing all depend on them. | Fixed mock list of six |
| Which file formats and sizes are accepted? | Upload validation and the format filter. | PDF, document, presentation, spreadsheet, and EPUB families; 100 MB per file; 20 per batch |
| Who may upload, edit, and delete materials? | Action visibility, and the future permission keys. | Mock user sees every action |
| Are duplicate files allowed? | Upload validation. | Allowed |
| What is the Library backend contract (storage, IDs, upload protocol, file URLs, server-side query)? | `LibraryService` is the single integration point. | In-memory mock shaped like a paged API |

New, from the Levels spec ([06-levels.md → Dependencies](./features/06-levels.md#dependencies)):

| Question | Why it matters | Interim |
|---|---|---|
| What fields does a level have? Not decided yet (user, 2026-12-04). | The form, table, and validation depend on it. | Code (unique), name, description, order |
| What are the initial seeded levels, and are they CEFR? | §B.7 seeds them at deployment. | Six CEFR-shaped mock levels |
| How do levels relate to themes, tasks, lessons, and groups? Deleting a level in use needs its own logic, which the backend hasn't decided yet (user, 2026-12-04). | Delete behavior and future level pickers. | Delete always succeeds |
| Who may create, edit, and delete levels? Not decided yet (user, 2026-12-04). | Action visibility and permission keys. | The mock user sees every action |
| How are level descriptions translated? Decided 2026-12-04: names are never translated and descriptions are. Open: entered by staff or AI, which languages are required, and the fallback. | The data model and the form. | One description, shown as entered |

New, from the Teacher Ratings spec ([08-teacher-ratings.md → Dependencies](./features/08-teacher-ratings.md#dependencies)). Scale, rating rules, visibility, moderation, and reporting were decided 2026-12-05 (see `product-overview.md` §B.12). Still open:

| Question | Why it matters | Interim |
|---|---|---|
| Which staff roles count as admin staff for ratings, and the permission keys | Route access; teachers must be excluded | Mock user sees everything |
| The backend contract, including how a changed rating is stored | `TeacherRatingsService` is the only integration point | In-memory mock |

New, from the Student Groups spec ([09-groups.md → Dependencies](./features/09-groups.md#dependencies)):

| Question | Why it matters | Interim |
|---|---|---|
| Later fields: subject, schedule dates, status | The form, table, and filters | Not built (name, description, one teacher, one level decided 2026-12-07) |
| Which roles view, create, edit, and delete groups; do teachers see only their own? | Action visibility and permission keys | Mock user sees everything |
| Deleting a level or teacher that groups use, or a group that lessons or attendance use | Delete behavior | Always succeeds |
| The backend contract, including the source of level, teacher, and student data | `GroupsService` is the only integration point | In-memory mock; levels copy the Levels seed |

New, from the AI Dashboard spec ([10-ai-dashboard.md → Dependencies](./features/10-ai-dashboard.md#dependencies)). These refine the existing "AI Dashboard model-provider configuration/permissions/content" item above. Models, defaults, and the override were decided on 2026-12-09. Still open:

| Question | Why it matters | Interim |
|---|---|---|
| Who may change defaults once permissions exist; the keys | Action visibility | Everyone |
| Whether generators may pick any model, or only some | The Model select in generation forms | Any of the four |
| Usage and token statistics (§B.11): here later, separate, or dropped | Scope | Out of scope |
| The backend contract, including where the model list comes from | `AiDashboardService` is the only integration point | In-memory mock |

New, from the Students spec ([11-students.md → Dependencies](./features/11-students.md#dependencies)). D1–D6 were decided on 2026-12-09. Still open:

| Question | Why it matters | Interim |
|---|---|---|
| Roles, a teacher-only view, field-level edit rights, and permission keys for students | Action visibility | Mock user sees everything |
| What happens to a deleted student's ratings and attendance (backend) | Delete behavior | Always succeeds; memberships only |
| The backend contract, and whether students share one `User` model | `StudentsService` is the only integration point | In-memory mock from Groups' seed |

New, from the Teachers spec ([12-teachers.md → Dependencies](./features/12-teachers.md#dependencies)). D1–D8 were decided on 2026-12-11. Still open:

| Question | Why it matters | Interim |
|---|---|---|
| Roles, field-level edit rights, and permission keys for teachers; ratings hidden from anyone who can't see Teacher Ratings | Action and column visibility | Mock user sees everything |
| Whether creating a teacher sends an activation email (§A) | The create flow | Record only, no account |
| What happens to a deleted teacher's ratings (backend) | Delete behavior | Not deleted on the frontend |
| The backend contract, and whether teachers share one `User` model | `TeachersService` is the only integration point | In-memory mock from Groups' and Teacher Ratings' seeds |

New, from the Dashboard spec ([13-dashboard.md → Dependencies](./features/13-dashboard.md#dependencies)). D1–D8 were decided on 2026-12-14. Still open:

| Question | Why it matters | Interim |
|---|---|---|
| Which widgets each role sees, including teachers and top management (the D1 matrix) | Widget visibility; reuses module permissions | Mock user sees every widget |
| One summary endpoint or each module's own endpoints (D8) | `DashboardService` is the only integration point | In-memory mock from each module's seed |

New, from the Roles spec ([14-roles.md → Dependencies](./features/14-roles.md#dependencies)). D1–D8 were decided on 2026-12-16. Still open:

| Question | Why it matters | Interim |
|---|---|---|
| Who may manage roles, and the permission keys | Route access and action visibility | Mock user sees everything |
| Whether a user whose role changes must sign in again (§A) | When a new role takes effect | Not built |
| The backend contract, including how it identifies system roles | `RolesService` is the only integration point | In-memory mock |

New, from the Permissions spec ([15-permissions.md → Dependencies](./features/15-permissions.md#dependencies)). D1–D10 were decided on 2026-12-16. Still open:

| Question | Why it matters | Interim |
|---|---|---|
| The backend contract: real keys, how the catalogue of pages and actions is shared, and how 403 is returned | A permission protects data only if the backend checks it | Frontend's own ids, in-memory mock |
| What the backend does with a request that no permission covers | Whether an uncontrolled action is really open | Open in the interface (D9) |
| Which roles may manage permissions, and whether someone may give a permission they don't have | Privilege escalation | Mock user's role has everything |
| When a permission change reaches users already signed in | Stale menus and access | The mock updates at once |

Shell assumptions to confirm:
- Sidebar sections, order, labels, and route paths are as in the shell spec.
- The shell is reachable without login until Authentication exists.
- Log out is a stub that does nothing visible.
- Page action buttons are enabled for styling review, with stub handlers.
- The page header is wanted despite having no Vuexy counterpart.
- When an overlay closes because of navigation (a sidebar item), focus goes to the page's `h1`, not back to the trigger. The shell spec asks for both; every other close returns focus to the trigger.

New, from the design system work:
- Design items, with interims, in [ui-context.md → Open items](./ui-context.md#open-items): control-border contrast (WCAG 1.4.11), form control and table surfaces, "System" theme, product name spelling, logo versus `primary` color.

## Important architecture decisions (already made)

- Zoneless change detection (`provideZonelessChangeDetection()`) — stays on; no Zone.js-dependent patterns.
- Standalone components + new control-flow syntax only.
- PrimeNG is the list-page standard (2026-12-03): `p-table`, `p-paginator`, `p-select`, the search input, and the select button, styled only through the shared preset mapped to our tokens. Bootstrap and `ng-bootstrap` cover everything else.
- No global data grid, pagination component, or pagination service: each feature owns its table, data, and list behavior, and `shared/ui/` holds presentation only. Forms are typed Reactive Forms. See [01-design-system.md → Part B](./features/01-design-system.md#part-b--application-wide-ui-standards).
- `@ng-bootstrap/ng-bootstrap` covers ordinary interactive primitives (modals, dropdowns, tooltips, etc.) instead of PrimeNG, to avoid double-theming cost.
- Bootstrap is compiled from Sass source, with tokens as Sass variables.
- The initial budget is 525 kB (raised from 500 kB on 2026-12-03 for PrimeNG). It still requires an icon subset and a lazy-loaded shell.
- Folders: `core/` for the shared foundation, one folder per interface (`admin/` now) holding its `admin-*` shell and its own `features/`, and `shared/` for reusable UI and helpers. See [code-standards.md](./code-standards.md#project-file-and-folder-organization).
- Every interface sits under one lazy shared route that owns i18n, language loading, and titles. Guards decide access only; Not Found and Access Denied are separate pages. See [architecture.md](./architecture.md#routing-and-interfaces).
- The product name is "alhirad AI" for now, with the logo mark in the sidebar. See [ui-context.md → Branding](./ui-context.md#branding).
- Staff notifications are out of scope for the MVP shell.
- Interface languages are English, Russian, Tajik, and Uzbek in Cyrillic, through Transloco, with every component localized. See [code-standards.md](./code-standards.md#localization).

## Session notes to resume work

The design system and admin shell are in place. Every admin route renders `admin/admin-placeholder-page/` until its feature replaces it, through `featureRoutes` in `admin/admin.routes.ts`. Before writing any UI code, re-check this file plus `architecture.md` and `ui-context.md` for whether the open questions above have since been answered. No spec exists yet for the next feature.
