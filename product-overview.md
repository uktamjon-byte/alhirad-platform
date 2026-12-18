# Product Overview — Education Platform

The current product name is **alhirad AI**.

This document captures the complete product vision as described by stakeholders, across both the admin panel (current implementation phase) and the student interface (future phase). Every item is tagged with its current status so that nothing is lost or silently upgraded into a confirmed requirement:

- **Confirmed** — explicitly established requirement.
- **Partially defined** — the feature itself is established, but important details are missing.
- **TODO** — requires discussion/clarification before it can be implemented.
- **Future** — outside the current (admin-panel) implementation phase.

See [product-scope.md](./product-scope.md) for the current-phase vs. future-phase boundary and the architectural constraints this creates for the admin panel.

---

## A. Authorization and Authentication

**Confirmed**
- Authorization page has two tabs: (1) Teachers and administrators, (2) Students.
- Email + password login.
- JWT-based authentication.
- Separate experiences for staff and students.
- Staff accounts (teachers, administrators, top management) require email activation before login.
- During staff registration, an activation code is sent by email; after successful activation, the account's activation status becomes `true`.
- Post-authentication routing is determined by authenticated role/permissions, not by any client-side signal:
  - Administrators, main administrators, teachers, top management → admin dashboard.
  - Students → student interface (future).

**Partially defined — Operating system detection**
- Original product idea: detect the user's OS and default to an authorization experience — Windows/macOS → staff tab, other OS → student tab.
- This is a **proposed convenience UX mechanism only**, never a security or authorization mechanism. Actual access must always be determined by authenticated identity and server-provided roles/permissions. A student may use Windows; a teacher may use another OS.
- Recommendation carried into scope: provide a manual portal-selection control so a user can override the OS-based default when it guesses wrong.

**TODO / Unresolved**
- Whether students authenticate with email/password, username/password, or another method.
- Whether students can self-register or must be created by administrators.
- Password reset functionality for all user types.
- Exact activation-code workflow and expiration rules.

---

## B. Admin Panel Functionality

### 1. Dashboard
**Partially defined** — A dashboard page exists for authorized staff users.
- Decided 2026-12-14 (user), see [13-dashboard.md](./context/features/13-dashboard.md):
  - The dashboard shows only data that built modules hold: overview tiles (students, teachers, groups, themes awaiting review), the themes awaiting review (oldest first), quick actions, groups by level, the AI default models, and the latest teacher feedback.
  - A widget appears only to users who may open the module it summarizes. There are no dashboard-specific permissions.
  - Latest feedback shows no student names and is never shown to teachers (§12).
  - No recent-uploads widget, no activity feed, and no charts or chart library.
  - Data loads on each visit and on a manual Refresh, with no auto-refresh.
- Decided 2026-12-16 (user), a visual refresh: a highlights carousel with a pause button, a theme status ring, and a chart of ratings per week for the last 8 weeks. These two drawings are the exception to "no charts" above; there is still no chart library. Latest feedback shows three comments under the chart.

**TODO**
- Which widgets each role sees, once roles and permission keys exist (including teachers and top management).
- The backend shape: one summary endpoint or each module's own endpoints.

### 2. Roles and Permissions
**Confirmed**
- Supported roles: Admin, Main admin, Administrator, Teacher, Student.
- Role-based **and** permission-based access control.
- Initial roles and permissions are predefined and seeded during deployment; the backend maintains a static default definition (backend seed implementation itself is out of scope for this documentation — only frontend requirements/behavior are documented here).

- Roles Management, decided 2026-12-16 (user; see [14-roles.md](./context/features/14-roles.md)):
  - Viewing, creating, and editing roles is in the current phase.
  - The five roles above are **system roles**: view only, never edited or deleted on the Roles page. Roles created by staff are **custom roles**.
  - A role has a required, unique name and an optional description. Custom names and descriptions are not translated.
  - Custom roles are deleted permanently, and only when no user has them.
  - A user has exactly one role. Custom roles are for staff accounts only.
  - Roles are assigned to users on the Users/Agents pages (§3), not on the Roles page.

- Permissions Management, decided 2026-12-16 (user; see [15-permissions.md](./context/features/15-permissions.md)):
  - Creating and editing permissions, and assigning them to roles, is in the current phase.
  - A permission controls exactly one page or action that the app already has, and each has at most one permission. Page access covers both the sidebar link and the page.
  - A permission may add a sidebar link to an existing page that has none. Its label is required in English and optional in the other languages.
  - System roles' permissions can be edited, though the roles can't.
  - Only custom permissions can be deleted, permanently, and only when no role has them.
  - An action also needs access to its page. A page or action with no permission is open to everyone in the admin panel.
  - The Teacher role can never get Teacher Ratings (§12), and Student gets no admin permissions.

**TODO**
- Which roles may manage roles and permissions, the real role matrix, and the backend's permission keys.
- How Admin, Main admin, and Administrator differ, and whether "top management" is a role.

### 3. User Management
**Confirmed**
- Separate management pages: Users/Agents (administrators, main administrators, top management), Teachers, Students.
- Each page supports appropriate CRUD operations.
- Individual user profiles; users can view and edit permitted profile information.
- Different roles may have different editable fields and permissions — do not assume every user can edit every field.

- Students, decided 2026-12-09 (user; see [11-students.md](./context/features/11-students.md)):
  - A student record has a required name and an optional email, unique when given. Other fields wait for the §A sign-in decision.
  - Students are deleted permanently. There is no status or deactivation.
  - A student's teachers and levels come only from their groups (§6). A student has no level or teacher of their own.
  - Group membership can be edited from both the group form and the student form.
  - Deleting a student removes their group memberships. What happens to their ratings (§12) and attendance (§13) is for the backend to decide.

- Teachers, decided 2026-12-11 (user; see [12-teachers.md](./context/features/12-teachers.md)):
  - A teacher record has a required name and a required email, unique. Other fields, including teaching specializations, wait for a decision.
  - Teachers are deleted permanently, with no status or deactivation. A teacher who leads a group can't be deleted until the group has another teacher (§6).
  - A teacher's levels and students come only from their groups. A teacher has no level of their own.
  - Groups can be assigned from the teacher form. Assigning a group moves it from its current teacher.
  - The Teachers pages show each teacher's average rating and count, and link to Teacher Ratings (§12) for the detail.

**Partially defined**
- Whether Users/Agents, Teachers, and Students share one underlying `User` model at the data level has not been finalized (noted for awareness; does not block the three separate management pages at the UI level).

**TODO**
- Password reset functionality for all user types.

### 4. Library
**Confirmed**
- Centralized educational library (books, presentations, PDFs, other documents/resources).
- Admin-side: upload, view, download, remove files; manage available resources.
- Students have **read-only** access (future interface).

### 5. Themes
**Confirmed**
- Educational themes, each with a description and explanation.
- Create themes manually; generate descriptions using AI; edit descriptions manually.
- Review and approve/reject AI-generated content.
- Teachers can review themes.
- Approved themes become available for use in lessons.
- Decided 2026-12-04 (user):
  - Every theme has a required title.
  - Themes don't belong to a level. They are independent and can be attached to students of any level.
  - Teachers create themes. Manually written themes need approval too.
  - A rejected theme has the status Rejected and can't be attached to a student.
  - Deleting a theme requires a specific staff permission.
  - To start, staff write the AI generation prompt in English.

**TODO**
- Theme categories. *Interim (user, 2026-12-04, not final):* two categories. **Topic** covers areas of life, such as cooking, exercise, or festivals. **Grammar** covers English grammar points, such as the present simple or past simple.
- Which roles approve, the full set of statuses, and what happens when an approved or rejected theme is edited.
- The difference between a theme's description and its explanation.
- The AI generation inputs (title, level, description, prompt). Not decided yet.
- The permission keys for creating, reviewing, and deleting themes.

### 6. Groups
**Confirmed**
- Create, view, edit groups.
- Delete groups, subject to permissions.
- Add students while creating a group, or to an existing group.
- Manage group membership.
- Decided 2026-12-07 (user):
  - A group has a name and a description.
  - Every group has exactly one teacher.
  - Every group belongs to one level, from the Levels module (§7).
  - A student can be in several groups at the same time.
  - Until Student management exists, students added to groups come from mock data.
- Decided 2026-12-09 (user): membership can also be edited from the student form (§3).

**Future / possible**
- Further group fields, such as subject, schedule dates, or status, may be added later.

**TODO**
- Which roles view, create, edit, and delete groups, whether teachers see only their own groups, and the permission keys.

### 7. Levels
**Confirmed**
- Educational levels with full CRUD functionality.
- Initial levels may be introduced through deployment seeds.

**TODO**
- The exact initial levels and their relationship with tasks and lessons. Themes don't belong to a level (decided 2026-12-04, see §5). Every group belongs to one level (decided 2026-12-07, see §6). Anything further is to be decided with the backend.

### 8. Notifications
**Confirmed (initial use case)**
- Teacher assigns homework to a student → student receives a notification in the student interface.

**TODO / Future**
- Additional notification types may be introduced later — not to be invented ahead of time.
- Staff notifications are out of scope for the MVP admin shell (decided 2026-11-05). The shell must stay extensible so they can be added later.

### 9. Task Management and AI Generation
**Confirmed**
- Tasks can be generated by AI or created manually.
- Initial task types:
  1. **Multiple-choice question** — four answer options, exactly one correct answer.
  2. **Picture description** — student receives an image and writes a description.
  3. **Essay** — student writes an essay in response to a prompt.
- Create, view, edit tasks; delete tasks subject to permissions.
- Review and approve/reject tasks; approved tasks become available for lessons.

**TODO**
- Tasks should be unique according to their theme and level — but the exact definition of "unique" (unique prompts? unique content? no repeated combinations?) is unresolved; do not assume.
- The task approval workflow and which roles can approve tasks.

### 10. Preferences
**Confirmed**
- Light and dark UI themes.
- Multiple interface languages: English, Russian, Tajik, and Uzbek (Cyrillic script).
- The selected language also influences AI-generated tasks and AI feedback shown to students (not just UI chrome).

**TODO**
- Whether language preference is account-specific or device-specific. Interim since 2026-11-06: saved per browser.
- Whether UI theme preference is account-specific or device-specific. Interim since 2026-11-06: saved per browser.
- How preferences behave across multiple devices.

### 11. AI Dashboard
**Partially defined**
- Eventually should support: selecting AI models used by the application, viewing model usage information, monitoring token consumption, displaying relevant AI usage statistics.
- Decided 2026-12-09 (user), see [10-ai-dashboard.md](./context/features/10-ai-dashboard.md):
  - Tasks and themes are created by hand or generated with AI. The AI models are Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, and Claude Haiku 5.5.
  - The dashboard sets a default model for each AI feature (task generation and theme generation). The person generating can switch to another model for that one generation.
  - There are no plans. Each model shows its name and a short description, with no prices.
  - Text is frontend translation keys for now. Permissions don't exist yet, so everyone can view the dashboard and change defaults.
  - This replaces an earlier same-day version built around abstract modules and plans, which the user rejected after review.

**TODO**
- Who may change defaults once permissions exist, and the permission keys.
- Whether generators may choose any model, or only some.
- Whether usage and token statistics become part of this dashboard.

### 12. Teacher Ratings
**Confirmed**
- Students can rate their teachers; ratings must be anonymous.
- Top management can review ratings for individual teachers.
- Ordinary teachers must **not** have access to information that identifies individual reviewers.
- Decided 2026-12-05 (user):
  - A rating is one overall score from 1 to 5, with an optional comment. There are no separate criteria.
  - A student may rate a teacher after each lesson. Rating is optional, a student can rate the same lesson only once, and a student can change a rating they gave earlier.
  - Ratings are anonymous to teachers: teachers can't see ratings at all. Admin staff can see which student gave each rating and comment.
  - Admin staff can't edit, hide, or delete ratings. No minimum number of ratings before results show, and no reports, date ranges, or exports for now.
  - Student feedback is the only rating source for now. Administrative evaluations may be added later.

**TODO**
- Which staff roles count as admin staff for ratings, and the permission keys.

### 13. Attendance
**Partially defined**
- Teachers can define student attendance after a lesson starts.

**TODO**
- Exact attendance workflow, statuses, and relationship with lessons.

### 14. Progress and Teacher Performance
**Future / Unconfirmed**
- Potential functionality: student progress tracking, teacher progress/performance tracking, student feedback and reviews, attendance-based indicators.
- Whether this functionality will be included in the product at all is **not yet decided** — must not be treated as a confirmed MVP requirement.

### 15. Parent Communication
**Future**
- Platform may eventually communicate with parents through a Telegram bot: student progress, attendance, other relevant student information, recommendations for parents.
- Requires clarification; not yet specified beyond this idea.

### 16. Accounting
**Documentation dependency — blocked**
- Expected to be specified in `functional_requirement_education_platform.pdf`, section "10. Бухгалтерский и финансовый учёт".
- **This PDF was searched for in the repository and is not present.** Accounting requirements cannot be specified until this document is provided. No accounting functionality has been invented here.

### 17. Lessons
**Partially defined**
- Expected to include: starting a lesson, assigning AI-generated tasks, providing AI feedback, viewing lesson history, monitoring student progress.

**TODO — blocked on the same missing PDF**
- The complete lesson workflow and progression rules require the functional requirements PDF referenced above, which is not present in the repository. No lesson states, progression rules, or assessment workflows have been invented here.

---

## C. Student Interface — Future Scope

Everything in this section is **Future** — part of the overall product vision, but not the current implementation target.

### C.1 Student Profile
Students can view and edit permitted profile information.

### C.2 Notifications
Students can see tasks assigned by their teachers through notifications in the header.

### C.3 Preferences
Students can switch between supported interface languages and light/dark themes.

### C.4 Active Lessons
Students can view all active lessons they are currently attending. A student may participate in multiple subjects simultaneously (e.g. English, JavaScript programming), each represented as a separate lesson.

### C.5 Library
Students can browse and view available educational resources, read-only.

### C.6 Assigned Tasks
Students can view tasks assigned to them, grouped/organized by the relevant lesson.

### C.7 Progress and Recommendations
Students can view their own progress, task-related feedback, and recommendations for improving performance.

### C.8 Lessons
**TODO — blocked on the same missing PDF.** The complete student lesson experience and progression workflow must be clarified using the functional requirements PDF; no workflow has been invented here.

---

## Outstanding Documentation Dependency

`functional_requirement_education_platform.pdf` is referenced by the source requirements (for Accounting §16 and Lessons §17/C.8) but **does not exist in this repository**. Until it is provided, Accounting cannot be specified at all, and the Lessons workflow (both admin-side and student-side) remains only partially defined.
