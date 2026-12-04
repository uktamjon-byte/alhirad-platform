// View models for the Levels UI. They are NOT an API contract: the level fields and the backend
// contract are undecided (see context/features/06-levels.md → Dependencies). Only LevelsService
// maps data into them.

export interface Level {
  id: string;
  /** A short label, such as "A1". Unique, ignoring case. */
  code: string;
  name: string;
  description: string;
  /** The level's place in the progression, from 1. */
  order: number;
  updatedAt: Date;
}

/** What the create and edit dialog sends. */
export type LevelChanges = Pick<Level, 'code' | 'name' | 'description' | 'order'>;

export const levelLimits = {
  code: 10,
  name: 100,
  description: 500,
  orderMin: 1,
  orderMax: 999
} as const;

export type LevelSort =
  | 'orderAsc'
  | 'orderDesc'
  | 'nameAsc'
  | 'nameDesc'
  | 'updatedAsc'
  | 'updatedDesc';

export const levelSorts: readonly LevelSort[] = [
  'orderAsc',
  'orderDesc',
  'nameAsc',
  'nameDesc',
  'updatedAsc',
  'updatedDesc'
];

export const defaultSort: LevelSort = 'orderAsc';

export const pageSizes = [10, 25, 50] as const;
export type PageSize = (typeof pageSizes)[number];

export interface LevelsQuery {
  search: string;
  sort: LevelSort;
  page: number;
  pageSize: PageSize;
}

export interface LevelPage {
  items: readonly Level[];
  total: number;
}

/** "A1 · Beginner", for confirmations and toasts. */
export function levelLabel(level: Pick<Level, 'code' | 'name'>): string {
  return `${level.code} · ${level.name}`;
}

/** Thrown by LevelsService when another level already has the code. */
export class DuplicateCodeError extends Error {
  constructor() {
    super('A level with this code already exists');
  }
}
