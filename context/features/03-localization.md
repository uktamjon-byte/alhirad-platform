# 03. Localization

## Purpose

Translate the admin interface into English, Russian, Tajik, and Uzbek, switching instantly from the topbar, and make every future component localized by default ([product-overview.md](../../product-overview.md) §B.10). **Implemented 2026-11-06.**

## Scope and requirements

- **Languages:** English (`en`, default), Русский (`ru`), Тоҷикӣ (`tg`), Ўзбекча (`uz-Cyrl`). Uzbek uses Cyrillic. All are left-to-right.
- **Switching:** the topbar language menu changes all interface text at once, with no reload, and updates `lang` on `<html>`. Language names always appear in their own language.
- **Saving:** the language and theme are saved in the browser and restored on reload.
- **Coverage:** all shell text is translated, including `aria-label`s, navigation, breadcrumbs, page titles, and page actions. The brand name "alhirad AI" and the mock user's name are not.
- **Fallback:** a missing translation shows the English text, never a raw key.
- **Font:** Noto Sans provides Russian, Tajik, and Uzbek letters.
- **Rules for future work:** the rules in [code-standards.md](../code-standards.md#localization), enforced by `npm run i18n:check` in `prebuild`.

## Technical constraints

- Use Transloco. See [Localization](../architecture.md#localization) for the setup.
- Keep translations in `src/app/core/i18n/translations/`, loaded per language by dynamic import, so only the active language downloads.
- Load the active language before first render, so users never see empty text.
- Preferences stay behind one service, so storage can move to the user account later ([product-scope.md](../../product-scope.md) §3).
- Longer languages must not clip or overflow in the sidebar, topbar, or page header.

## Out of scope

- Right-to-left languages.
- Formatting numbers per language. Dates are formatted per language since the topbar greeting (2026-11-17); see [code-standards.md](../code-standards.md#localization).
- Saving the language to the user account, and the language of AI-generated content (§B.10).

## Acceptance criteria

- Each of the four languages renders across the whole shell, including screen-reader labels.
- Switching is instant, updates `<html lang>`, and survives a reload, as does the theme.
- Russian, Tajik, and Uzbek render in Noto Sans, including Tajik and Uzbek letters. The language menu shows Cyrillic names on every page, so the regular weight always loads; other weights load only when used.
- No label clips or overflows in any language at 320px, 768px, or 1280px, except that a long breadcrumb may shorten with an ellipsis.
- `npm run i18n:check` passes, and fails on hard-coded text, a key missing from a language, or an unknown key.
- `npm run build` stays within the initial budget.

## Dependencies

- **Needs:** [02-admin-dashboard-shell.md](./02-admin-dashboard-shell.md).
- **Blocking decisions:** none. Tajik and Uzbek translations need review by a native speaker; see [progress-tracker.md](../progress-tracker.md#open-questions).
- **Unblocks:** every future feature, which adds its text to the translation files.
