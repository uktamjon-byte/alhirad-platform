// View models for the Themes UI. They are NOT an API contract: the backend contract and several
// fields are undecided (see context/features/07-themes.md → Dependencies). Only ThemesService maps
// data into them.

/** Every theme is reviewed, including hand-written ones. A rejected theme can't be attached to a student. */
export type ThemeStatus = 'pending' | 'approved' | 'rejected';

export const themeStatuses: readonly ThemeStatus[] = ['pending', 'approved', 'rejected'];

// Literal keys, so the i18n checker sees them.
export const statusLabels: Readonly<Record<ThemeStatus, string>> = {
  pending: 'themes.status.pending',
  approved: 'themes.status.approved',
  rejected: 'themes.status.rejected'
};

export const statusBadges: Readonly<Record<ThemeStatus, string>> = {
  pending: 'bg-label-warning',
  approved: 'bg-label-success',
  rejected: 'bg-label-danger'
};

/**
 * INTERIM (user, 2026-12-04, not final): a topic is an area of life, such as cooking or festivals;
 * grammar is an English grammar point, such as the present simple.
 */
export type ThemeCategory = 'topic' | 'grammar';

export const themeCategories: readonly ThemeCategory[] = ['topic', 'grammar'];

export const categoryLabels: Readonly<Record<ThemeCategory, string>> = {
  topic: 'themes.category.topic',
  grammar: 'themes.category.grammar'
};

export interface Theme {
  id: string;
  title: string;
  category: ThemeCategory;
  description: string;
  explanation: string;
  status: ThemeStatus;
  updatedAt: Date;
}

/** What the create and edit form sends. */
export type ThemeChanges = Pick<Theme, 'title' | 'category' | 'description' | 'explanation'>;

// Chosen for now, to revisit once the module is in use (user, 2026-12-04).
export const themeLimits = {
  title: 150,
  description: 1000,
  explanation: 10000
} as const;

export type ThemeSort = 'titleAsc' | 'titleDesc' | 'updatedAsc' | 'updatedDesc';

export const themeSorts: readonly ThemeSort[] = ['titleAsc', 'titleDesc', 'updatedAsc', 'updatedDesc'];

export const defaultSort: ThemeSort = 'titleAsc';

export const pageSizes = [10, 25, 50] as const;
export type PageSize = (typeof pageSizes)[number];

export interface ThemesQuery {
  search: string;
  category: ThemeCategory | null;
  status: ThemeStatus | null;
  sort: ThemeSort;
  page: number;
  pageSize: PageSize;
}

export interface ThemePage {
  items: readonly Theme[];
  total: number;
}

/** Thrown by ThemesService when no theme has the id. */
export class ThemeNotFoundError extends Error {
  constructor() {
    super('Theme not found');
  }
}
