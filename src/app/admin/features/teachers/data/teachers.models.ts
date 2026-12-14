// View models for the Teachers UI. They are NOT an API contract: the backend contract is undecided
// (see context/features/12-teachers.md → Dependencies). Only TeachersService maps data into them.

/** A level from the Levels module. */
export interface LevelRef {
  id: string;
  code: string;
  name: string;
  /** The level's place in the progression. */
  order: number;
}

/** A group the teacher leads, with what the teacher pages show about it. */
export interface TeacherGroup {
  id: string;
  name: string;
  level: LevelRef;
  studentCount: number;
}

/** The teacher's student ratings, from Teacher Ratings (D5). */
export interface TeacherRatingSummary {
  /** Null when there are no ratings. */
  averageScore: number | null;
  ratingCount: number;
}

/**
 * Decided (user, 2026-12-11, D1–D3): a required name and a required, unique email. Levels and
 * students come only from the teacher's groups, so the service derives them.
 */
export interface Teacher {
  id: string;
  name: string;
  email: string;
  /** By name. */
  groups: readonly TeacherGroup[];
  /** The distinct levels of the groups, in level order. */
  levels: readonly LevelRef[];
  /** Distinct students across the groups: a student in two of them counts once. */
  studentCount: number;
  rating: TeacherRatingSummary;
  createdAt: Date;
  updatedAt: Date;
}

/** A teacher as other records refer to one. */
export interface PersonRef {
  id: string;
  name: string;
}

/**
 * A group as the form and picker show it, with its current teacher. In the form, a group whose
 * teacher isn't the one being edited moves to them on Save (D4).
 */
export interface AssignableGroup extends TeacherGroup {
  teacher: PersonRef;
}

/** What the add and edit form sends. `groupIds` are the groups the teacher should lead (D4). */
export interface TeacherChanges {
  name: string;
  email: string;
  groupIds: readonly string[];
}

// Limits (D1). The email is required and unique ignoring case.
export const teacherLimits = {
  name: 100,
  email: 254
} as const;

export interface GroupSearch {
  search: string;
  /** Groups already in the form, left out of the results. */
  excludeIds: readonly string[];
  limit: number;
}

export interface GroupSearchResult {
  items: readonly AssignableGroup[];
  /** Every match, including those past the limit. */
  total: number;
}

/** Sorts groups by name, in the browser's locale. */
export function byGroupName(a: { name: string }, b: { name: string }): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
}

/** The levels the list can filter by. */
export interface TeacherOptions {
  levels: readonly LevelRef[];
}

/** The groups filter: every teacher, or only those without a group (D7). */
export type GroupsFilter = 'all' | 'none';

export const groupsFilters: readonly GroupsFilter[] = ['all', 'none'];

export type TeacherSort =
  | 'nameAsc'
  | 'nameDesc'
  | 'groupsAsc'
  | 'groupsDesc'
  | 'studentsAsc'
  | 'studentsDesc'
  | 'ratingAsc'
  | 'ratingDesc'
  | 'addedAsc'
  | 'addedDesc';

export const teacherSorts: readonly TeacherSort[] = [
  'nameAsc',
  'nameDesc',
  'groupsAsc',
  'groupsDesc',
  'studentsAsc',
  'studentsDesc',
  'ratingAsc',
  'ratingDesc',
  'addedAsc',
  'addedDesc'
];

export const defaultSort: TeacherSort = 'nameAsc';

export const pageSizes = [10, 25, 50] as const;
export type PageSize = (typeof pageSizes)[number];

/** The highest score a rating can have (§B.12). */
export const maxScore = 5;

export interface TeachersQuery {
  /** Matches the name or the email. */
  search: string;
  /** A level id: teachers with any group at that level. An unknown id matches nothing. */
  level: string | null;
  groups: GroupsFilter;
  sort: TeacherSort;
  page: number;
  pageSize: PageSize;
}

export interface TeacherPage {
  items: readonly Teacher[];
  total: number;
}

/** Thrown by TeachersService when another teacher already has the email (ignoring case). */
export class DuplicateTeacherEmailError extends Error {
  constructor() {
    super('A teacher with this email already exists');
  }
}

/** Thrown by TeachersService when no teacher has the id. */
export class TeacherNotFoundError extends Error {
  constructor() {
    super('Teacher not found');
  }
}

/** Thrown by TeachersService on delete while the teacher leads groups (D2). */
export class TeacherHasGroupsError extends Error {
  constructor() {
    super('The teacher leads groups');
  }
}
