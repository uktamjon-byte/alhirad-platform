# 08. Teacher Ratings

## Purpose

Students rate their teachers after lessons, and admin staff review the ratings for each teacher ([product-overview.md](../../product-overview.md) §B.12). This phase builds the **admin-side review pages only**, against an in-memory mock with no backend. Submitting a rating happens in the student interface, which is Future (§C). It is the fourth list page, built on the [Levels](./06-levels.md) and [Themes](./07-themes.md) patterns and [01-design-system.md → Part B](./01-design-system.md#part-b--application-wide-ui-standards). **Written 2026-12-05 and revised the same day with the user's decisions. Approved and built (2026-12-05).**

## Scope and requirements

### Rating sources

Student feedback is the only source now. Administrative evaluations may come later. The one thing built for that now is a `source` field on every rating, with the single value `student`, and every summary is computed per source. There is no source filter, no source column, and no pluggable source abstraction until a second source exists. Adding one later means a new value for `source`, a source filter, and its own summary card; nothing else changes.

### How students give feedback (context only, not built)

Decided by the user (2026-12-05):

- A student may rate the teacher **after each lesson**. Rating is optional.
- The rating is **one overall score from 1 to 5**, with an optional written comment. There are no separate criteria.
- A student **rates a lesson at most once**, and **can change that rating later**. The changed rating replaces the old one, so one lesson counts once per student.

Lessons are blocked on the missing PDF, so a rating carries only an opaque `lessonId`. The admin pages show nothing about the lesson until Lessons exists.

### Visibility

Decided by the user (2026-12-05):

- **Teachers can't see ratings at all**, their own or anyone else's.
- **Admin staff see everything, including which student gave each rating and comment.** "Anonymous" means anonymous to teachers.
- Hiding UI is not access control ([architecture.md](../architecture.md#storage-model-authentication-and-access-control)). The backend must never return ratings to a teacher, and the route gets a permission guard once Authentication exists. *For now* the mock user sees everything.

### Data model (view model, not an API contract)

**`TeacherRating`**, one rating:

| Field | Rules |
|---|---|
| `id` | Set by the service |
| `teacherId` | The rated teacher |
| `student` | The student who rated: `id` and `name`. Shown only to admin staff |
| `lessonId` | The lesson rated. Not shown until Lessons exists |
| `source` | `student` only, see above |
| `score` | Whole number 1–5 (decided) |
| `comment` | Optional plain text, at most 1,000 characters, shown as entered, never translated. The limit is interim |
| `submittedAt` | When the rating was first given; shown as a date only |
| `updatedAt` | When the student last changed it; null if never changed |

**`TeacherRatingSummary`**, one per teacher on the list page: `teacherId`, `teacherName`, `ratingCount`, `averageScore` (null when there are none), `distribution` (count per score, 1–5), and `lastRatedAt`. Computed from each rating's current score by the service, as a backend would.

Teachers and students come from the mock until User Management exists. Their fields here are only an id and a name.

### Page: `/teacher-ratings` (teacher list)

Replaces the placeholder. Mirrors `/levels`; only the differences are listed.

- **Page header:** **Teacher ratings**, breadcrumb Dashboard › Insights › Teacher ratings, as the navigation gives it. **No actions:** the page is read-only.
- **Toolbar:** search on teacher name (300 ms debounce). No filters.
- **Table** (`p-table`, lazy, rows tracked by teacher id):

  | Column | Content | Align | Sortable |
  |---|---|---|---|
  | Teacher | Initials avatar, then the name as a link to the teacher's ratings page (heading color, weight 500) | Start | By name (default, ascending) |
  | Average | `ti-star` and the average to one decimal, "4.6 / 5", with `formatNumber`; "—" with "No ratings yet" for assistive technology when there are none | End | Yes |
  | Ratings | The count, tabular; from `sm`, and "19 ratings" under the name below that | End | Yes |
  | Last rating | Localized date; hidden below `md` | Start | Yes |

  No sideways scroll (B8, user 2026-12-09); below `md`, headers wrap. No actions column: the name link is the only action. Teachers with no ratings are listed, and sort last by Average.
- **Paginator:** 10, 25, 50. **URL state** (`q`, sort, page, page size) through `shared/list/list-params.ts`.

### Page: `/teacher-ratings/:teacherId` (one teacher)

- **Header:** the teacher's name as the title, breadcrumb Dashboard › Teacher ratings › Teacher. No actions.
- **Layout:** the summary card above the feedback card, with the average and the distribution side by side inside it from `md`. From `xxl` the two cards sit side by side (4 and 8 columns). Side by side at `xl` cut off the feedback table's Date column at 1280px.
- **Summary card:** the average in large type with `ti-star` and "out of 5", the rating count ("Based on 23 ratings", plural keys), and a distribution of five rows, 5 down to 1, each a Bootstrap `.progress` bar with its count and percentage as text, so the score isn't shown by bar length alone. A heading names the source, "Student feedback", which leaves room for a second source's card later.
- **Feedback card** (B8 structure):
  - **Toolbar:** a score filter (`p-select`, "All scores", 5 … 1), a "With comments only" filter (`p-selectbutton`: All, With comments), and a sort select (Newest, Oldest, Highest score, Lowest score). No text search.
  - **Table:**

    | Column | Content |
    |---|---|
    | Student | Initials avatar and the student's name, as text (no link until student profiles exist) |
    | Score | Soft badge "4 / 5": `bg-label-success` for 4–5, `bg-label-warning` for 3, `bg-label-danger` for 1–2, with the number always in the text |
    | Comment | Line breaks kept; muted "No comment" when empty. Below `md`, it and the date sit under the student's name instead (no sideways scroll, B8) |
    | Date | The date given; if changed, a muted "Edited" with the change date below. Date only, no time. Hidden below `md` |

  - **Paginator** and **URL state** (`score`, `comments`, sort, page, page size), as on the list. "Newest" and "Oldest" sort by `submittedAt`.

Outline icons only, so scores are numbers with one `ti-star`, never a row of filled stars ([ui-context.md → Icon system](../ui-context.md#icon-system)).

### Managing ratings

Read-only (accepted by the user, 2026-12-05): staff don't edit, hide, or delete ratings. Only the student who gave a rating can change it, in the student interface.

### States

| Where | State | What shows |
|---|---|---|
| List | First load, refresh, error | B7, as in Levels |
| List | Empty (no teachers) | `ti-star`, "No teachers to show" |
| List | No results | `ti-search`, and **Clear search** |
| Teacher page | Loading, error | B7 inside the page body, header shown, with **Try again** |
| Teacher page | Unknown teacher id | Error state "Teacher not found", with a link back to Teacher ratings |
| Teacher page | No ratings yet | Summary card shows "No ratings yet"; the feedback card shows `ti-inbox`, "No feedback yet" |
| Teacher page | No results for the filters | `ti-search`, and **Clear filters** |
| Any | Confirmation | None: nothing on these pages changes data |

A visually hidden live region announces the result count after a search or filter change, with plural keys.

### Mock and the service boundary

- `TeacherRatingsService`, provided on the feature route, is the only code that touches data: `listTeachers(query)`, `getSummary(teacherId)`, and `listRatings(teacherId, query)`. Moving to HTTP changes only this file. Paging, sorting, filtering, and averages happen in the service, as a backend would.
- 300–600 ms latency. For review only, the search text `error` fails `listTeachers`.
- Seed: about 15 teachers and 40 students with English sample names, two teachers with no ratings, and 0–40 ratings per teacher across all scores, about a third without a comment and about a tenth edited. Generated from a fixed seed, so reloads match.

## Technical constraints

- **Folders:** `admin/features/teacher-ratings/`, mirroring Levels: `teacher-ratings.routes.ts` (lazy, claimed in `featureRoutes`, one parent providing `TeacherRatingsService` with the list and `:teacherId` children), `pages/` (list, teacher), `components/` (toolbars, tables, summary card), and `data/`.
- **State:** signals, with the URL as the source of list state. The feature owns both tables; no shared grid.
- **Numbers, dates, and plurals** through `core/i18n/intl-format.ts`.
- **Icons:** `ti-star`, `ti-search`, `ti-refresh`, `ti-inbox`, all in the subset. No new icons.
- **PrimeNG:** `p-table`, `p-paginator`, `p-select`, `p-selectbutton`, `p-iconfield`, all already themed. No new dependencies or token modules.
- **Text:** a `teacherRatings` key group in all four languages. Comments and names are user data and aren't translated.
- **Bundle:** everything in the lazy chunk.

## Out of scope

- The student-side rating form, and changing a rating, both in the student interface.
- Any page or view of ratings for teachers.
- Administrative evaluations, and any other source.
- Rating criteria, reports, date ranges, exports, charts over time, and comparisons between teachers (accepted by the user, 2026-12-05).
- A minimum number of ratings before results show (accepted: none).
- Moderation: hiding, deleting, or replying to ratings.
- Links to teacher or student profiles, groups, or lessons.

## Acceptance criteria

- `/teacher-ratings` passes the same list checks as Levels: search, sort on all four columns by mouse and keyboard with `aria-sort`, paging, URL state, Back, and every list state.
- The teacher page shows the summary and distribution, which agree with the feedback table; each rating shows its student; edited ratings say so; the score and comments filters and the sort combine, survive a reload, and work with Back; unknown ids and teachers with no ratings show their states.
- Dates show no time.
- Four languages, light and dark, 320, 768, and 1280px with no overflow, and no console errors.
- `npm run build` passes under budget, with `icons:check` and `i18n:check`; `progress-tracker.md` is updated.

## Dependencies

- **Needs:** Part B and the Levels list patterns (done). No other feature.
- **Decided** (user, 2026-12-05): the 1–5 score with an optional comment; optional rating after each lesson, changeable by the student; teachers see no ratings; admin staff see who rated; read-only; no minimum count; no reporting; dates without time.
- **Still open,** neither blocking the build:
  1. **Which roles count as admin staff,** and the permission keys. *Interim:* the mock user sees everything; teachers will be excluded once roles exist.
  2. **The backend contract,** including how a changed rating is stored. `TeacherRatingsService` is the only integration point.
- **Unblocks:** the admin side of administrative evaluations later, and a "Ratings" section on teacher profiles once User Management exists.
