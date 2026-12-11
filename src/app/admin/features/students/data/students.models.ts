// View models for the Students UI. They are NOT an API contract: the backend contract is undecided
// (see context/features/11-students.md → Dependencies). Only StudentsService maps data into them.

/** A teacher, as far as Students needs one until Teacher management exists. */
export interface PersonRef {
  id: string;
  name: string;
}

/** A level from the Levels module. */
export interface LevelRef {
  id: string;
  code: string;
  name: string;
  /** The level's place in the progression. */
  order: number;
}

/** A group the student is in, with what the student page shows about it. */
export interface StudentGroup {
  id: string;
  name: string;
  level: LevelRef;
  teacher: PersonRef;
}

/**
 * Decided (user, 2026-12-09, D1–D3): a required name and an optional, unique email. Teachers and
 * levels come only from the student's groups, so the service derives them; a student has none of
 * their own.
 */
export interface Student {
  id: string;
  name: string;
  email: string | null;
  /** By name. */
  groups: readonly StudentGroup[];
  /** The distinct levels of the groups, in level order. */
  levels: readonly LevelRef[];
  /** The distinct teachers of the groups, by name. */
  teachers: readonly PersonRef[];
  createdAt: Date;
  updatedAt: Date;
}

/** The groups, levels, and teachers the list can filter by. */
export interface StudentOptions {
  groups: readonly { id: string; name: string }[];
  levels: readonly LevelRef[];
  teachers: readonly PersonRef[];
}

/** What the add and edit form sends. Groups go as the full list of ids (D4). */
export interface StudentChanges {
  name: string;
  /** Empty when not given. */
  email: string;
  groupIds: readonly string[];
}

// Limits (D1). The email is optional, and unique ignoring case when given.
export const studentLimits = {
  name: 100,
  email: 254
} as const;

export interface GroupSearch {
  search: string;
  /** Groups already chosen, left out of the results. */
  excludeIds: readonly string[];
  limit: number;
}

export interface GroupSearchResult {
  items: readonly StudentGroup[];
  /** Every match, including those past the limit. */
  total: number;
}

/** Sorts groups by name, in the browser's locale. */
export function byGroupName(a: StudentGroup, b: StudentGroup): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
}

/** The group filter's value for students in no group. Group ids never take this form. */
export const noGroup = 'none';

export type StudentSort = 'nameAsc' | 'nameDesc' | 'groupsAsc' | 'groupsDesc' | 'addedAsc' | 'addedDesc';

export const studentSorts: readonly StudentSort[] = [
  'nameAsc',
  'nameDesc',
  'groupsAsc',
  'groupsDesc',
  'addedAsc',
  'addedDesc'
];

export const defaultSort: StudentSort = 'nameAsc';

export const pageSizes = [10, 25, 50] as const;
export type PageSize = (typeof pageSizes)[number];

export interface StudentsQuery {
  /** Matches the name or the email. */
  search: string;
  /** A group id, or `noGroup`; an unknown id matches nothing. */
  group: string | null;
  /** A level id: students in any group with that level. */
  level: string | null;
  /** A teacher id: students in any group with that teacher. */
  teacher: string | null;
  sort: StudentSort;
  page: number;
  pageSize: PageSize;
}

export interface StudentPage {
  items: readonly Student[];
  total: number;
}

/** Thrown by StudentsService when another student already has the email (ignoring case). */
export class DuplicateStudentEmailError extends Error {
  constructor() {
    super('A student with this email already exists');
  }
}

/** Thrown by StudentsService when no student has the id. */
export class StudentNotFoundError extends Error {
  constructor() {
    super('Student not found');
  }
}
