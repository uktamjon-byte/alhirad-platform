// UI view models for the Dashboard (13-dashboard.md). Not an API contract: whether the backend
// sends one summary or each module's own figures is open (D8).

import { Score } from '../../teacher-ratings/data/teacher-ratings.models';
import { ThemeCategory, ThemeStatus } from '../../themes/data/themes.models';

export interface DashboardOverview {
  students: { total: number; withoutGroup: number };
  teachers: { total: number; withoutGroups: number };
  /** `levelsInUse` counts only levels that have at least one group. */
  groups: { total: number; levelsInUse: number };
  themes: { total: number; awaitingReview: number };
}

/** What the Highlights carousel reports. A count of 0 or a null leaves its slide out. */
export interface DashboardHighlights {
  themesAwaitingReview: number;
  /** When the longest-waiting theme was last saved, or null when none waits. */
  oldestWaitingSince: Date | null;
  studentsWithoutGroup: number;
  teachersWithoutGroups: number;
  /** The mean score of every rating, or null without ratings. Never shown to teachers (§B.12). */
  averageScore: number | null;
  ratingCount: number;
}

/** A theme waiting for review. It has waited since it was last saved, which set it to Pending. */
export interface ReviewItem {
  id: string;
  title: string;
  category: ThemeCategory;
  waitingSince: Date;
}

export interface ReviewQueue {
  /** The longest-waiting first (D2), at most the limit asked for. */
  items: ReviewItem[];
  /** Every theme awaiting review, not only the items shown. */
  total: number;
}

/** Themes in each status, for the ring (D12). */
export type ThemeStatusCounts = Readonly<Record<ThemeStatus, number>>;

/** One level that has groups, for Groups by level. */
export interface LevelSummary {
  id: string;
  code: string;
  name: string;
  groupCount: number;
  /** Distinct students in this level's groups. */
  studentCount: number;
  /**
   * `studentCount` as a fraction of every student in any group, from 0 to 1. A student in groups at
   * two levels counts at both, so the shares can add up to more than 1.
   */
  share: number;
}

/** An AI feature and the model it uses by default. Read-only here: the AI Dashboard changes it. */
export interface AiDefault {
  key: string;
  /** A full Tabler class written as a literal, so the icon checker sees it. */
  icon: string;
  /** A translation key, owned by the AI Dashboard. */
  name: string;
  /** A product name, not translated. */
  modelName: string;
}

/**
 * One student rating for Student feedback (D4). Deliberately has no student: staff who need the
 * student open Teacher Ratings, and teachers never see ratings (§B.12).
 */
export interface FeedbackItem {
  id: string;
  teacherId: string;
  teacherName: string;
  score: Score;
  /** Empty when the student wrote no comment. */
  comment: string;
  submittedAt: Date;
}

/** Ratings submitted in one calendar week. */
export interface RatingWeek {
  /** Monday, at midnight local time. */
  start: Date;
  count: number;
}

export interface StudentFeedbackSummary {
  /** The mean score of every rating, or null without ratings. */
  averageScore: number | null;
  ratingCount: number;
  /** The last eight weeks, oldest first; the last one is the current week, so it's still filling. */
  weeks: RatingWeek[];
  /** The newest ratings that have a comment, at most the limit asked for. */
  latestComments: FeedbackItem[];
}
