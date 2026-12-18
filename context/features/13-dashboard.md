# 13. Dashboard

## Purpose

The Dashboard at `/dashboard` is the admin panel's landing page. It gives staff a short overview of the center: how many students, teachers, and groups there are, what is waiting for them, and quick ways to reach the work they do most ([product-overview.md](../../product-overview.md) §B.1). This phase builds the frontend against an in-memory mock, with no backend. **Written 2026-12-14. The user accepted every recommendation (D1–D8) and the three slices the same day; see [Dependencies](#dependencies). All three slices are built (2026-12-14): `dashboard-routes` is a lazy 26.10 kB, and the initial bundle is unchanged.**

The page summarizes other modules and links to them. It owns no business data or rules of its own.

**Visual refresh (user, 2026-12-16).** The user found the page understyled and static, and approved a new layout with a highlights carousel, in two slices: **A** (layout, carousel, tiles, quick actions) and **B** (theme status ring, feedback chart, level bars, review badges). Both are built (2026-12-16): `dashboard-routes` is 46.96 kB and the initial bundle 506.25 kB. See [Dependencies](#dependencies), D9–D12.

## Scope and requirements

### What the dashboard may show

Only data that a built module already holds. Each item below exists in that module's mock and spec today:

| Module | Data available | Spec |
|---|---|---|
| Students | Count; students in no group | [11-students.md](./11-students.md) |
| Teachers | Count; teachers with no groups | [12-teachers.md](./12-teachers.md) |
| Groups | Count; each group's level and student count | [09-groups.md](./09-groups.md) |
| Levels | The levels, in order | [06-levels.md](./06-levels.md) |
| Themes | Count by status (Pending review, Approved, Rejected); `updatedAt` | [07-themes.md](./07-themes.md) |
| Teacher Ratings | Each rating's teacher, score, comment, and `submittedAt` | [08-teacher-ratings.md](./08-teacher-ratings.md) |
| AI Dashboard | The default model for each AI feature | [10-ai-dashboard.md](./10-ai-dashboard.md) |

**Not available, so not shown:** Users/Agents, Tasks, Attendance, and Lessons don't exist; AI usage and token statistics are out of scope (§B.11); no module records who changed what, so there is no activity history; Progress and Teacher Performance are Future (§B.14).

### Page layout

- **Page header:** "Dashboard". No breadcrumb, as the shell already hides it on this page. One action, **Refresh** (D5). The topbar greeting already welcomes the user, so the page adds no greeting.
- **Body:** Bootstrap grid rows of cards, in this order (layout of the 2026-12-16 refresh):

| Row | Widget | Width | Slice |
|---|---|---|---|
| 1 | **Highlights** | `col-xl-6` | A |
| 1 | **Overview tiles** | `col-xl-6`, 2×2 from `xl` | 1, A |
| 2 | **Quick actions** | `col-12`, five across from `md` | 1, A |
| 3 | **Groups by level** | `col-lg-7` | 2, B |
| 3 | **Theme status**, above **AI generation** | `col-lg-5` | B, 2 |
| 4 | **Awaiting review** | `col-lg-7` | 1, B |
| 4 | **Student feedback** | `col-lg-5` | 3, B |

Recent uploads is not built (D3). The page stays at these eight widgets: anything more needs a decision.

### Widgets

Each widget is a card with an `h2.h6` title. Where a widget lists items, **View all** in its header goes to the module page.

0. **Highlights** (slice A, D9). A small carousel of our own (one signal, a timer, and CSS) on a primary gradient card (`$app-highlight-bg`), with up to three slides. Each has one large number, a title, one line of text, a button, and a decorative icon:
   - **Themes awaiting review**, with the date the longest-waiting one has waited since → `/themes?status=pending`.
   - **Students not in a group**, with the teachers-without-groups count → `/users/students?group=none`. With no such students, the slide is about the teachers instead → `/users/teachers?groups=none`.
   - **Average student rating** out of 5, over every rating, with the number of ratings → `/teacher-ratings`. Like every rating figure, never for teachers (§B.12).

   A slide with nothing to report is left out. With none left, a single slide says everything is up to date. Slides change every 7 seconds and stop on hover, on keyboard focus, and with the **Pause** button. Under `prefers-reduced-motion` it starts paused and slides change without moving. Controls: a dot per slide, Previous, Pause, and Next, all translated. `NgbCarousel` was tried and dropped: the `i18n` markers in its template add 19 kB to the initial bundle (525.54 kB, over the 525 kB budget), and its labels are English only.
1. **Overview tiles.** The whole tile is clickable and lifts on hover, and numbers count up once, on the first load. Each tile is a card with a soft icon circle, the value in tabular figures, the label as a link to the module's page, and one muted secondary line. Links can't nest, so the label and the secondary line are separate links. The secondary lines reuse filters those pages already read from the URL, with wording that needs no plurals:
   - **Students** (`ti-users`, `bg-label-primary`): total, linking to `/users/students`. Secondary: "Not in a group: 4", linking to `/users/students?group=none`.
   - **Teachers** (`ti-user`, `bg-label-info`): total, linking to `/users/teachers`. Secondary: "Without groups: 2", linking to `/users/teachers?groups=none`.
   - **Groups** (`ti-users-group`, `bg-label-success`): total, linking to `/groups`. Secondary: "Levels in use: 6", counting only levels that have groups, with no link.
   - **Awaiting review** (`ti-category`, `bg-label-warning`): Pending review themes, linking to `/themes?status=pending`. Secondary: "Themes in total: 21", linking to `/themes`.

   A Students or Teachers secondary line with a count of 0 says so in plain text ("Every student is in a group", "Every teacher has a group"), with no link.
2. **Awaiting review** (D2). Up to five Pending review themes, oldest `updatedAt` first, so the longest-waiting come first. The header shows the total in a soft pill and **View all** to `/themes?status=pending`. Each row shows an icon for the category (hidden below `sm`), the title linking to `/themes/:id` (one line, full text in `title`), then the category and "Waiting since *date*" in muted text, and a badge with the calendar days waited ("6 days", or "Today"). The widget doesn't approve or reject anything: that belongs to Themes slice 3. Tasks join this list once Tasks has review (§B.9).
3. **Quick actions** (D6). A strip of five links, each a soft icon above a label, going only to routes that exist:
   - **Create group** → `/groups/new` (`ti-users-group`)
   - **Add student** → `/users/students/new` (`ti-users`)
   - **Add teacher** → `/users/teachers/new` (`ti-user`)
   - **Create theme** → `/themes/new` (`ti-category`)
   - **Open the library** → `/library` (`ti-books`). The upload modal has no URL, so this only opens the page, and its label says so.

   The first four labels reuse `admin.actions.*` keys. Nothing links to Tasks, Attendance, or Users/Agents until those pages exist ([ai-workflow-rules.md](../ai-workflow-rules.md#feature-scoping-rules)).
4. **Groups by level** (slice 2). One row per level that has groups, in level order: the code badge and the name, then "5 groups · 62 students" (plural keys). The student count is distinct students in that level's groups, the same number the Students list gives for that level filter. A slim Bootstrap `progress` bar (`$app-progress-height-sm`), in one color per row, filling once on load and hidden from assistive technology, shows that count as a share of every student in any group. A student in groups at two levels counts at both, so the bars can add up to more than 100%. The numbers are text, so color isn't the only signal. Each row links to `/groups?level=<id>`, and **View all** to `/groups`. No chart library (D7). With no groups, the empty state offers **Create group**.
   **Theme status** (slice B, D12). An SVG ring of approved, pending, and rejected themes, with the approved share in the center. The list beside it has each count, linking to `/themes?status=`, so the ring itself is decorative. **View all** goes to `/themes`. With no themes: `ti-category`, "No themes yet".
5. **AI generation** (slice 2). Each AI feature (task generation, theme generation) with its icon, its name, and "Default model: Claude Opus 5.5" below it. The feature names are the AI Dashboard's own keys, carried in its data. **Manage models** links to `/ai-dashboard`. With no AI features: `ti-sparkles`, "No AI features yet". Read-only: defaults change only on the AI Dashboard. No usage statistics.
6. **Student feedback** (slice 3, rebuilt in slice B; D4, D10, D11). Called Latest feedback until 2026-12-16. Three parts:
   - The average score out of 5 and the number of ratings.
   - Ratings per calendar week (Monday to Sunday, local time) for the last eight weeks, as plain CSS bars with their counts. The current week is highlighted, and is still filling. Each bar has its week and count as text for assistive technology.
   - The three newest ratings that have a comment, in Teacher Ratings' Newest order: the teacher's name linking to `/teacher-ratings/:teacherId`, the score badge in Teacher Ratings' colors, a one-line excerpt, and the date.

   **View all** goes to `/teacher-ratings`. The same teacher can appear more than once. **No student names:** staff who need them open Teacher Ratings. Shown only to admin staff and top management who can see Teacher Ratings, never to teachers (§B.12).

### Role-specific content (D1)

No role or permission pattern exists in code yet ([architecture.md](../architecture.md#storage-model-authentication-and-access-control)). Teachers' access to most modules is undecided (§B.6, §B.3), and "top management" isn't defined as a role ([progress-tracker.md](../progress-tracker.md#open-questions)).

- **A widget appears only when the user may open the module it summarizes.** The dashboard reuses each module's permission and adds no keys of its own. A quick action appears only when the user may perform that action.
- **Teachers never see Student feedback** or any rating figure (§B.12).
- **Built** with [15-permissions.md](./15-permissions.md) slice 4 (2026-12-17): widgets, Highlights slides, overview tiles, and quick actions follow the mock user's permissions, and hidden widgets don't load. The per-role matrix below is still open.

The per-role matrix stays open until roles and permission keys exist. A check means "if the role may open that module":

| Widget | Admin, Main admin, Administrator | Top management | Teacher |
|---|---|---|---|
| Highlights | ✓, each slide by its module | ✓, each slide by its module | Open; never the rating slide |
| Overview tiles | ✓ | ✓ | Open: only their own groups and students? |
| Awaiting review | ✓ | Open | ✓, if teachers review themes (§B.5) |
| Quick actions | ✓, filtered by permission | Open | Create theme only (§B.5: teachers create themes) |
| Groups by level | ✓ | ✓ | Open |
| Theme status | ✓ | ✓ | ✓, if teachers may open Themes |
| AI generation | ✓ | ✓ | ✓ |
| Student feedback | ✓, if they may see ratings | ✓ (§B.12) | ✗ never |

Hiding a widget is never access control. The backend must not return data the user may not see.

### Data loading and refresh (D5)

- **When:** each time the page opens, and when the user presses **Refresh**. No polling, no live updates.
- **Independent widgets:** each data widget loads, fails, and retries on its own, so one failing module leaves the rest of the page usable. Refresh reloads every data widget at once.
- **Mock limit:** like Teachers (12-teachers D6), the dashboard reads each module's seed function. Changes made on other pages don't show here until a backend exists, and a reload resets them.

### States

Every data widget defines all of these ([B7](./01-design-system.md#b7-common-ui-states)). The page has no page-level loading or error state.

| State | What shows |
|---|---|
| First load | B7 spinner in the card body, `aria-busy` on the card. Overview tiles show one spinner card across the row |
| Refresh | Content kept and dimmed (`opacity-50`), `aria-busy`; the Refresh button busy (B3) |
| Error | `app-empty-state` error variant with **Try again** for that widget only |
| Empty | Awaiting review: `ti-circle-check`, "Nothing waiting for review". Groups by level: `ti-users-group`, "No groups yet", with **Create group**. Theme status: `ti-category`, "No themes yet". Student feedback: `ti-inbox`, "No feedback yet". Tiles show 0 |
| Success | The data. Refresh shows no toast: the updated numbers are the feedback |

A visually hidden live region announces "Dashboard updated" after Refresh.

### Responsive behavior

- **Below `sm`:** one column: tiles stacked full width, then each card. Quick actions go two across, the last one full width.
- **`sm`–`lg`:** tiles two by two, and cards full width.
- **`lg`:** cards in pairs as in the layout table, and tiles in one row of four under Highlights. **`xl` and up:** tiles 2×2 beside Highlights.
- Long Russian, Tajik, and Uzbek labels wrap, with no fixed widths. No horizontal scroll at 320px.

### Mock and the service boundary

- **`DashboardService`**, provided on the feature route, is the only code that touches data. One method per data widget: `highlights()` (slice A), `overview()`, `reviewQueue(limit)` (slice 1), `groupsByLevel()`, `aiDefaults()` (slice 2), `themeStatus()` and `studentFeedback(commentLimit)` (slice B). Moving to HTTP changes only this file. One summary endpoint or each module's own endpoints is decided with the backend (D8).
- **Seed:** read-only calls to existing seed functions. Groups' `createMockData()` is the source Students and Teachers build their people and memberships from, so the counts match those pages. Also `createMockThemes()`, Teacher Ratings' `createMockData()`, and `createMockFeatures()` with `mockModels`. No new sample data. Each slice imports only the seeds its widgets need.
- **Counting in the mock** stands in for the backend. It uses the modules' own types and status values, such as `ThemeStatus`, and doesn't re-implement any module's rules.
- 300–600 ms latency per method, independently, so the widgets load independently. For review only: `?mock=fail` fails every widget, `?mock=fail-highlights`, `?mock=fail-overview`, `?mock=fail-review`, `?mock=fail-levels`, `?mock=fail-themes`, `?mock=fail-ai`, and `?mock=fail-feedback` fail one, and `?mock=empty` empties all of them.

## Technical constraints

- **Folders:** `admin/features/dashboard/`: `dashboard.routes.ts` (lazy, claimed in `featureRoutes` at `dashboard` with title `admin.nav.dashboard` and an empty breadcrumb, which removes its placeholder), `pages/dashboard-page/`, `components/` with one component per widget, and `data/` (models, mock, service).
- **Modular widgets, no framework:** each data widget is a plain standalone component that injects `DashboardService`, owns its load state, and exposes `load()` for the page's Refresh. No widget registry, configurable layout, drag-and-drop, or shared "dashboard card" base class. Adding a widget means adding a component and a service method.
- **Reuse:** `app-empty-state`, `.avatar` and the soft colors, `bg-label-*` badges, `core/i18n/intl-format.ts` for numbers and dates, and Themes' `categoryLabels`.
- **No PrimeNG:** Bootstrap cards, `list-group`, and `progress` cover the page.
- **Icons:** `ti-users`, `ti-user`, `ti-users-group`, `ti-category`, `ti-books`, `ti-chevron-right`, `ti-refresh`, `ti-circle-check`, and later `ti-sparkles`, `ti-star`, `ti-inbox`, all in the subset. Slice A adds `ti-player-pause` and `ti-player-play`. Slice B adds none.
- **Text:** a `dashboard` key group in all four languages.
- **Bundle:** everything is in the lazy `dashboard` chunk, which every user loads first. The initial bundle must not grow.

## Out of scope

- Approving or rejecting, editing, or deleting anything from the dashboard. Actions happen on module pages.
- Recent uploads (D3), an activity feed, or an audit log.
- Charts and a chart library (D7), except the weekly ratings chart (D10) and theme ring (D12); date ranges, other trends, comparisons, exports, and reports (§B.12 rules out rating reports for now).
- AI usage, tokens, and cost (§B.11).
- Users/Agents, Tasks, Attendance, Lessons, Accounting, Progress, and Parent Communication widgets until those modules exist or are decided.
- Staff notifications (out of scope for the MVP shell).
- Personalizing the layout, such as hiding, reordering, or saving widgets.
- Role-based landing pages. They belong to Authentication ([architecture.md](../architecture.md#routing-and-interfaces)).

## Acceptance criteria

- `/dashboard` replaces the placeholder and shows the slice's widgets in the order above. Every figure matches the module page it links to, on a fresh load.
- Each tile label, secondary line, list row, View all, and quick action opens the right page with the right filter applied.
- Each data widget shows its loading, empty, and error states on its own, and Try again reloads only that widget. Refresh reloads all of them with the busy state and the announcement.
- No link leads to a placeholder or a missing page.
- Four languages, light and dark, at 320, 768, 1280, and 1600px with no overflow and no raw keys. No console errors.
- `npm run build` passes under budget, with `icons:check` and `i18n:check`. The initial bundle is unchanged. `progress-tracker.md` is updated.

## Dependencies

- **Needs:** Part B, and the seed functions of Groups, Themes, Teacher Ratings, and AI Dashboard (all built).
- **Slices** (approved 2026-12-14): (1) Overview tiles, Awaiting review, Quick actions, and Refresh; (2) Groups by level and AI generation; (3) Latest feedback.
- **Decided** (user, 2026-12-14, every recommendation accepted; recorded in `product-overview.md` §B.1):
  - **D1 — Roles:** a widget appears only when the user may open the module it summarizes, with no dashboard permission keys. The matrix stays open.
  - **D2 — Needs attention:** themes in Pending review, oldest first.
  - **D3 — Recent uploads:** not built. It repeats the Library's Newest sort and isn't actionable.
  - **D4 — Latest feedback:** built, without student names, for admin staff and top management only.
  - **D5 — Refresh:** load on every visit, plus a manual Refresh button. No auto-refresh.
  - **D6 — Quick actions:** the five above; the library action only opens `/library`.
  - **D7 — Charts:** none. Groups by level uses Bootstrap progress bars.
  - **D8 — Backend shape:** decided with the backend. `DashboardService` hides the difference.
- **Decided** (user, 2026-12-16, visual refresh):
  - **D9 — Highlights carousel:** built, changing slides every 7 seconds, with a pause button.
  - **D10 — Weekly ratings chart (slice B):** ratings per week for the last 8 weeks, in plain CSS. The one exception to D7 and to "no trends" below. No "+18%" comparisons, because no module stores past totals.
  - **D11 — Feedback rows (slice B):** three comments instead of five, to make room for the chart. Ratings without a comment are skipped.
  - **D12 — Theme status ring (slice B):** approved, pending, and rejected themes, in plain SVG.
- **Still open:** the role matrix (D1, waiting on roles and permission keys and the "top management" definition), and the backend contract (D8).
- **Unblocks:** a role-based landing page after sign-in, and widgets for Tasks, Attendance, and Users/Agents as those modules arrive.
