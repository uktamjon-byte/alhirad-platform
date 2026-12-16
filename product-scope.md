# Product Scope — Education Platform

This document draws the line between what is being built **right now** and what belongs to **future phases** of the education platform. The full feature-by-feature detail (with Confirmed / Partially defined / TODO / Future tags) lives in [product-overview.md](./product-overview.md); this document only states the boundary and the architectural constraints that boundary creates.

**We are currently developing only the ADMIN PANEL.** The student interface and other future functionality described in the product overview exist to give full product context — they are not an instruction to implement them now, and nothing below should be read as expanding the current scope without separate approval.

---

## 1. Current phase — building now

- Admin panel application.
- Admin-side layout and navigation (sidebar, navbar, routing, theming).
- Vuexy-inspired design system (see this conversation's analysis of the Vuexy Bootstrap admin template for the visual/UX reference — rebuilt as original Angular code, not copied).
- Admin-side pages and components for the functionality marked **Confirmed** or **Partially defined** in product-overview.md (e.g. dashboard shell, roles management, roles/permissions enforcement, user/teacher/student management pages, library, themes, groups, levels, notifications, task management, preferences, AI dashboard shell, teacher ratings, attendance).
- Frontend authorization and permission-aware UI patterns (role-based routing, conditionally rendered UI based on permissions).
- A reusable architecture that can support future student functionality without rearchitecting (see §3).

## 2. Explicitly future phase — not being built now

- The complete student interface (profile, notifications, preferences, active lessons, library browsing, assigned tasks, progress/recommendations, student-side lessons).
- Parent communication through a Telegram bot.
- Accounting (also blocked on a missing source document — see §4).
- Staff notifications, including any notification UI in the admin shell.
- Progress tracking and teacher-performance functionality — not yet decided whether it ships at all; must not be treated as an MVP requirement.
- Any functionality marked **TODO** or **Future** in product-overview.md that is not explicitly listed in §1 above — including: permission *editing* UI (add/update permissions, assign permissions to roles — managing roles themselves is current-phase since 2026-12-16, and so is enforcement of the seeded defaults), additional notification types beyond the single confirmed homework-assignment case, and anything dependent on the missing requirements PDF.

## 3. Forward-compatibility constraints on the current build

The admin panel must be designed with the complete product vision in mind, even though it only implements the current-phase functionality. Concretely:

- **User management** — the Users/Agents, Teachers, and Students management pages/data access should be structured so that a future unification (or continued separation) of the underlying `User` model doesn't require a UI rewrite.
- **Roles & permissions** — permission checks should be applied consistently across the application now, even though the UI for *editing* permissions is future work; this avoids retrofitting access control later.
- **Lesson & task management** — data and component structure should anticipate that students will eventually interact with assigned tasks and lessons, even though the student-facing views are future work.
- **Notifications** — the notification system (even with only the single confirmed use case implemented) should be built so additional notification types and a future student-facing notification surface can be added without redesign.
- **Preferences** — language and theme preference storage should be structured so that the unresolved account-vs-device scoping question can be answered later without a breaking change.

## 4. Open documentation dependency

`functional_requirement_education_platform.pdf` is referenced by the source requirements as the authority for **Accounting** (section "10. Бухгалтерский и финансовый учёт") and for the complete **Lessons** workflow (both admin- and student-side). This file was searched for in the repository and **does not exist here**. As a result:

- Accounting is undocumented and out of scope until the PDF is supplied.
- The Lessons feature is only partially defined (high-level capabilities only); its full workflow and progression rules are blocked on the same document.

**Action needed from the user:** provide `functional_requirement_education_platform.pdf` (or confirm it should be sourced from elsewhere) so Accounting and Lessons can be fully specified in product-overview.md.
