// MOCK DATA. Sample teachers until a backend exists. Deleted together with TeachersService's
// in-memory store. Names and emails are English samples; entered data isn't translated.
//
// Decided (user, 2026-12-11, D6): the teachers, groups, and levels come from the Groups feature's
// seed function, and the rating summaries from Teacher Ratings' seed function, both read-only. The
// teacher ids already match, so all three pages agree on load. Each feature keeps its own copy
// afterwards, so a change on one page doesn't show on the others until a backend exists.

import { createMockData as createGroupsMockData } from '../../groups/data/groups.mock';
import { createMockData as createRatingsMockData } from '../../teacher-ratings/data/teacher-ratings.mock';
import { LevelRef, TeacherRatingSummary } from './teachers.models';

// For review only: searching for exactly this text makes the mock list fail, so the error state
// can be seen.
export const mockFailingSearch = 'error';

export interface TeacherRecord {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface GroupRecord {
  id: string;
  name: string;
  level: LevelRef;
  teacherId: string;
  studentIds: string[];
}

export interface MockData {
  teachers: TeacherRecord[];
  groups: GroupRecord[];
  levels: LevelRef[];
  /** By teacher id. Teachers with no ratings have no entry. */
  ratings: ReadonlyMap<string, TeacherRatingSummary>;
}

export function createMockData(): MockData {
  const seed = createGroupsMockData();
  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();

  // Fixed formulas rather than random numbers, so reloads match. Every teacher has an email (D1).
  const teachers = seed.teachers.map(({ id, name }, index): TeacherRecord => {
    const addedDaysAgo = 200 + ((index * 61) % 500);
    const editedDaysAgo = (index * 23) % addedDaysAgo;
    return {
      id,
      name,
      email: `${name.toLocaleLowerCase().replace(/\s+/g, '.')}@example.com`,
      createdAt: new Date(now - addedDaysAgo * day),
      updatedAt: new Date(now - editedDaysAgo * day)
    };
  });

  const groups = seed.groups.map(
    (group): GroupRecord => ({
      id: group.id,
      name: group.name,
      level: group.level,
      teacherId: group.teacher.id,
      studentIds: group.students.map((student) => student.id)
    })
  );

  return { teachers, groups, levels: seed.levels, ratings: summarizeRatings() };
}

/** Each teacher's average and count, from every current rating, as Teacher Ratings computes them. */
function summarizeRatings(): Map<string, TeacherRatingSummary> {
  const totals = new Map<string, { sum: number; count: number }>();
  for (const rating of createRatingsMockData().ratings) {
    const total = totals.get(rating.teacherId) ?? { sum: 0, count: 0 };
    totals.set(rating.teacherId, { sum: total.sum + rating.score, count: total.count + 1 });
  }
  return new Map(
    [...totals].map(([teacherId, { sum, count }]) => [
      teacherId,
      { averageScore: sum / count, ratingCount: count }
    ])
  );
}
