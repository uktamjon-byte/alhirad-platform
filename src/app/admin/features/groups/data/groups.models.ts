// View models for the Groups UI. They are NOT an API contract: the backend contract is undecided
// (see context/features/09-groups.md → Dependencies). Only GroupsService maps data into them.

/** A teacher or student, as far as Groups needs one until User Management exists. */
export interface PersonRef {
  id: string;
  name: string;
}

/** A level from the Levels module. */
export interface LevelRef {
  id: string;
  code: string;
  name: string;
  /** The level's place in the progression; sorts the Level column and filter. */
  order: number;
}

/**
 * Decided (user, 2026-12-07): a name and description, exactly one teacher, and one level. A
 * student may be in several groups at once.
 */
export interface Group {
  id: string;
  name: string;
  description: string;
  level: LevelRef;
  teacher: PersonRef;
  students: readonly PersonRef[];
  updatedAt: Date;
}

/** A row in the list: the member count instead of the members, as a backend would send it. */
export type GroupListItem = Omit<Group, 'students'> & { studentCount: number };

/** The levels and teachers a group can have: the list's filters and the form's selects. */
export interface GroupOptions {
  levels: readonly LevelRef[];
  teachers: readonly PersonRef[];
}

/** What the create and edit form sends. Members go as the full list of ids. */
export interface GroupChanges {
  name: string;
  description: string;
  levelId: string;
  teacherId: string;
  studentIds: readonly string[];
}

// Interim limits (09-groups.md). The description is optional.
export const groupLimits = {
  name: 100,
  description: 500
} as const;

export interface StudentSearch {
  search: string;
  /** Students already chosen, left out of the results. */
  excludeIds: readonly string[];
  limit: number;
}

export interface StudentSearchResult {
  items: readonly PersonRef[];
  /** Every match, including those past the limit. */
  total: number;
}

export type GroupSort =
  | 'nameAsc'
  | 'nameDesc'
  | 'levelAsc'
  | 'levelDesc'
  | 'studentsAsc'
  | 'studentsDesc'
  | 'updatedAsc'
  | 'updatedDesc';

export const groupSorts: readonly GroupSort[] = [
  'nameAsc',
  'nameDesc',
  'levelAsc',
  'levelDesc',
  'studentsAsc',
  'studentsDesc',
  'updatedAsc',
  'updatedDesc'
];

export const defaultSort: GroupSort = 'nameAsc';

export const pageSizes = [10, 25, 50] as const;
export type PageSize = (typeof pageSizes)[number];

export interface GroupsQuery {
  search: string;
  /** A level id; an unknown id matches nothing. */
  level: string | null;
  /** A teacher id; an unknown id matches nothing. */
  teacher: string | null;
  sort: GroupSort;
  page: number;
  pageSize: PageSize;
}

export interface GroupPage {
  items: readonly GroupListItem[];
  total: number;
}

/** Thrown by GroupsService when no group has the id. */
export class GroupNotFoundError extends Error {
  constructor() {
    super('Group not found');
  }
}

/** Thrown by GroupsService when another group already has the name (ignoring case and spaces). */
export class DuplicateGroupNameError extends Error {
  constructor() {
    super('A group with this name already exists');
  }
}

/** Sorts people by name, in the browser's locale. */
export function byName(a: PersonRef, b: PersonRef): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
}

// Soft tones for initials avatars. Danger is left out, so a colour never reads as a warning.
const avatarTones = ['bg-label-primary', 'bg-label-success', 'bg-label-info', 'bg-label-warning'] as const;

/** A stable soft tone per person, so the same student keeps one colour everywhere. */
export function avatarTone(id: string): string {
  let hash = 0;
  for (const char of id) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return avatarTones[Math.abs(hash) % avatarTones.length];
}

/** "Amelia Hart" → "AH", for initials avatars. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toLocaleUpperCase())
    .join('');
}
