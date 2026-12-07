// View models for the Teacher Ratings UI. They are NOT an API contract: the backend contract is
// undecided (see context/features/08-teacher-ratings.md → Dependencies). Only TeacherRatingsService
// maps data into them.

/**
 * Where a rating comes from. Student feedback is the only source for now; administrative
 * evaluations may be added later as a new value here.
 */
export type RatingSource = 'student';

export type Score = 1 | 2 | 3 | 4 | 5;

/** Highest first, as the distribution and the score filter list them. */
export const scores: readonly Score[] = [5, 4, 3, 2, 1];

export const maxScore = 5;

export interface PersonRef {
  id: string;
  name: string;
}

/**
 * One rating. A student rates a lesson at most once, and may change that rating later, which
 * replaces it. Admin staff see the student; teachers never see ratings.
 */
export interface TeacherRating {
  id: string;
  teacherId: string;
  student: PersonRef;
  /** Opaque until Lessons exists; not shown. */
  lessonId: string;
  source: RatingSource;
  score: Score;
  /** Empty when the student wrote no comment. */
  comment: string;
  submittedAt: Date;
  /** When the student last changed the rating, or null if never. */
  updatedAt: Date | null;
}

/** One teacher's student ratings, summarized. */
export interface TeacherRatingSummary {
  teacherId: string;
  teacherName: string;
  ratingCount: number;
  /** Null when the teacher has no ratings. */
  averageScore: number | null;
  distribution: Readonly<Record<Score, number>>;
  lastRatedAt: Date | null;
}

export const pageSizes = [10, 25, 50] as const;
export type PageSize = (typeof pageSizes)[number];

export interface Page<T> {
  items: readonly T[];
  total: number;
}

// The teacher list.

export type TeacherSort =
  | 'nameAsc'
  | 'nameDesc'
  | 'averageAsc'
  | 'averageDesc'
  | 'countAsc'
  | 'countDesc'
  | 'lastAsc'
  | 'lastDesc';

export const teacherSorts: readonly TeacherSort[] = [
  'nameAsc',
  'nameDesc',
  'averageAsc',
  'averageDesc',
  'countAsc',
  'countDesc',
  'lastAsc',
  'lastDesc'
];

export const defaultTeacherSort: TeacherSort = 'nameAsc';

export interface TeachersQuery {
  search: string;
  sort: TeacherSort;
  page: number;
  pageSize: PageSize;
}

// One teacher's ratings.

export type RatingSort = 'newest' | 'oldest' | 'highest' | 'lowest';

export const ratingSorts: readonly RatingSort[] = ['newest', 'oldest', 'highest', 'lowest'];

export const defaultRatingSort: RatingSort = 'newest';

export const ratingSortLabels: Readonly<Record<RatingSort, string>> = {
  newest: 'teacherRatings.feedback.sortNewest',
  oldest: 'teacherRatings.feedback.sortOldest',
  highest: 'teacherRatings.feedback.sortHighest',
  lowest: 'teacherRatings.feedback.sortLowest'
};

export type CommentFilter = 'all' | 'withComments';

export interface RatingsQuery {
  score: Score | null;
  comments: CommentFilter;
  sort: RatingSort;
  page: number;
  pageSize: PageSize;
}

/** Soft badge color for a score. The number is always shown too, so color is never the only cue. */
export function scoreTone(score: Score): string {
  if (score >= 4) {
    return 'bg-label-success';
  }
  return score === 3 ? 'bg-label-warning' : 'bg-label-danger';
}

/** "Aziza Karimova" → "AK", for the avatar. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toLocaleUpperCase())
    .join('');
}

/** Thrown by TeacherRatingsService for an unknown teacher id. */
export class TeacherNotFoundError extends Error {
  constructor() {
    super('Teacher not found');
  }
}
