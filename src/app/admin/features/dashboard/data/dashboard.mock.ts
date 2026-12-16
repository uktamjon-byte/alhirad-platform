// MOCK DATA. The Dashboard has no sample data of its own: it reads the other modules' seed
// functions, read-only, as Teachers does (12-teachers.md D6). Groups' seed is the source Students
// and Teachers build their people and memberships from, so the counts match those pages on load.
// Changes made on other pages don't show here until a backend exists.

import { createMockFeatures, mockModels } from '../../ai-dashboard/data/ai-dashboard.mock';
import { createMockData as createGroupsMockData } from '../../groups/data/groups.mock';
import { createMockData as createRatingsMockData } from '../../teacher-ratings/data/teacher-ratings.mock';
import { createMockThemes } from '../../themes/data/themes.mock';
import {
  AiDefault,
  DashboardHighlights,
  DashboardOverview,
  FeedbackItem,
  LevelSummary,
  RatingWeek,
  ReviewItem,
  StudentFeedbackSummary,
  ThemeStatusCounts
} from './dashboard.models';

/**
 * Review-only switches, read from the page URL by the service: `?mock=fail` fails every widget,
 * `?mock=empty` empties all of them, and these fail one: `fail-highlights`, `fail-overview`,
 * `fail-review`, `fail-levels`, `fail-themes`, `fail-ai`, and `fail-feedback`.
 */
export const mockSwitchParam = 'mock';

export interface DashboardSnapshot {
  highlights: DashboardHighlights;
  overview: DashboardOverview;
  /** Every theme awaiting review, the longest-waiting first. */
  awaitingReview: ReviewItem[];
  /** Levels that have groups, in level order. */
  levels: LevelSummary[];
  aiDefaults: AiDefault[];
  themeStatus: ThemeStatusCounts;
  /** `latestComments` holds every comment; the service cuts it to the limit. */
  feedback: StudentFeedbackSummary;
}

export function createSnapshot(): DashboardSnapshot {
  const { groups, teachers, students } = createGroupsMockData();
  const themes = createMockThemes();

  const studentsInGroups = new Set(groups.flatMap((group) => group.students.map((s) => s.id)));
  const teachersWithGroups = new Set(groups.map((group) => group.teacher.id));
  const levelsInUse = new Set(groups.map((group) => group.level.id));

  const awaitingReview = themes
    .filter((theme) => theme.status === 'pending')
    .map(({ id, title, category, updatedAt }) => ({ id, title, category, waitingSince: updatedAt }))
    .sort((a, b) => a.waitingSince.getTime() - b.waitingSince.getTime());

  const studentsWithoutGroup = students.filter((s) => !studentsInGroups.has(s.id)).length;
  const teachersWithoutGroups = teachers.filter((t) => !teachersWithGroups.has(t.id)).length;
  const feedback = summarizeFeedback();

  return {
    highlights: {
      themesAwaitingReview: awaitingReview.length,
      oldestWaitingSince: awaitingReview[0]?.waitingSince ?? null,
      studentsWithoutGroup,
      teachersWithoutGroups,
      averageScore: feedback.averageScore,
      ratingCount: feedback.ratingCount
    },
    overview: {
      students: { total: students.length, withoutGroup: studentsWithoutGroup },
      teachers: { total: teachers.length, withoutGroups: teachersWithoutGroups },
      groups: { total: groups.length, levelsInUse: levelsInUse.size },
      themes: { total: themes.length, awaitingReview: awaitingReview.length }
    },
    awaitingReview,
    levels: summarizeLevels(groups, studentsInGroups.size),
    aiDefaults: createMockFeatures().map(({ key, icon, name, defaultModelId }) => ({
      key,
      icon,
      name,
      modelName: mockModels.find((model) => model.id === defaultModelId)?.name ?? defaultModelId
    })),
    themeStatus: {
      approved: themes.filter((theme) => theme.status === 'approved').length,
      pending: awaitingReview.length,
      rejected: themes.filter((theme) => theme.status === 'rejected').length
    },
    feedback
  };
}

type SeedGroup = ReturnType<typeof createGroupsMockData>['groups'][number];

function summarizeLevels(groups: SeedGroup[], studentsInGroups: number): LevelSummary[] {
  const byLevel = new Map<string, { level: SeedGroup['level']; groups: number; students: Set<string> }>();
  for (const group of groups) {
    const entry = byLevel.get(group.level.id) ?? { level: group.level, groups: 0, students: new Set() };
    entry.groups++;
    group.students.forEach((student) => entry.students.add(student.id));
    byLevel.set(group.level.id, entry);
  }
  return [...byLevel.values()]
    .sort((a, b) => a.level.order - b.level.order)
    .map(({ level, groups: groupCount, students }) => ({
      id: level.id,
      code: level.code,
      name: level.name,
      groupCount,
      studentCount: students.size,
      share: studentsInGroups > 0 ? students.size / studentsInGroups : 0
    }));
}

// Newest first by submission, ties by id: the order Teacher Ratings' Newest sort uses. The student
// is dropped here, so it never reaches the widget.
function summarizeFeedback(): StudentFeedbackSummary {
  const { teachers, ratings } = createRatingsMockData();
  const names = new Map(teachers.map((teacher) => [teacher.id, teacher.name]));
  const items: FeedbackItem[] = ratings
    .map(({ id, teacherId, score, comment, submittedAt }) => ({
      id,
      teacherId,
      teacherName: names.get(teacherId) ?? '',
      score,
      comment,
      submittedAt
    }))
    .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime() || b.id.localeCompare(a.id));

  return {
    averageScore:
      items.length > 0 ? items.reduce((sum, item) => sum + item.score, 0) / items.length : null,
    ratingCount: items.length,
    weeks: countByWeek(items.map((item) => item.submittedAt)),
    latestComments: items.filter((item) => item.comment !== '')
  };
}

const weekCount = 8;

/** The last eight weeks, Monday to Sunday in local time, ending with the current one. */
function countByWeek(dates: Date[]): RatingWeek[] {
  const now = new Date();
  const monday = now.getDate() - ((now.getDay() + 6) % 7);
  return Array.from({ length: weekCount }, (_, index) => {
    // Built from calendar days, so a clock change can't shift a week's start.
    const day = monday - (weekCount - 1 - index) * 7;
    const start = new Date(now.getFullYear(), now.getMonth(), day);
    const end = new Date(now.getFullYear(), now.getMonth(), day + 7);
    return { start, count: dates.filter((date) => date >= start && date < end).length };
  });
}

export const emptySnapshot: DashboardSnapshot = {
  highlights: {
    themesAwaitingReview: 0,
    oldestWaitingSince: null,
    studentsWithoutGroup: 0,
    teachersWithoutGroups: 0,
    averageScore: null,
    ratingCount: 0
  },
  overview: {
    students: { total: 0, withoutGroup: 0 },
    teachers: { total: 0, withoutGroups: 0 },
    groups: { total: 0, levelsInUse: 0 },
    themes: { total: 0, awaitingReview: 0 }
  },
  awaitingReview: [],
  levels: [],
  aiDefaults: [],
  themeStatus: { approved: 0, pending: 0, rejected: 0 },
  feedback: { averageScore: null, ratingCount: 0, weeks: [], latestComments: [] }
};
