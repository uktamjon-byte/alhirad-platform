import { Injectable } from '@angular/core';

import { createMockData, mockFailingSearch } from './teacher-ratings.mock';
import {
  Page,
  PersonRef,
  RatingSort,
  RatingsQuery,
  Score,
  TeacherNotFoundError,
  TeacherRating,
  TeacherRatingSummary,
  TeacherSort,
  TeachersQuery
} from './teacher-ratings.models';

// The Teacher Ratings feature's only data access. Provided on the feature route. Read-only: staff
// don't change ratings (08-teacher-ratings.md).
//
// MOCK: an in-memory store with simulated latency. Paging, sorting, filtering, and averages happen
// here, as a backend would do them, so moving to HTTP changes only this file. It is NOT an API
// contract.
@Injectable()
export class TeacherRatingsService {
  private readonly data = createMockData();

  async listTeachers(query: TeachersQuery): Promise<Page<TeacherRatingSummary>> {
    await latency();
    const search = query.search.trim().toLocaleLowerCase();
    if (search === mockFailingSearch) {
      throw new Error('Mock list failure');
    }
    const matches = this.data.teachers
      .filter((teacher) => !search || teacher.name.toLocaleLowerCase().includes(search))
      .map((teacher) => this.summarize(teacher));
    return paged(matches.sort(teacherComparators[query.sort]), query);
  }

  async getSummary(teacherId: string): Promise<TeacherRatingSummary> {
    await latency();
    return this.summarize(this.findTeacher(teacherId));
  }

  async listRatings(teacherId: string, query: RatingsQuery): Promise<Page<TeacherRating>> {
    await latency();
    this.findTeacher(teacherId);
    const matches = this.data.ratings.filter(
      (rating) =>
        rating.teacherId === teacherId &&
        (query.score === null || rating.score === query.score) &&
        (query.comments === 'all' || rating.comment !== '')
    );
    return paged(matches.sort(ratingComparators[query.sort]), query);
  }

  private findTeacher(teacherId: string): PersonRef {
    const teacher = this.data.teachers.find((candidate) => candidate.id === teacherId);
    if (!teacher) {
      throw new TeacherNotFoundError();
    }
    return teacher;
  }

  private summarize(teacher: PersonRef): TeacherRatingSummary {
    const ratings = this.data.ratings.filter((rating) => rating.teacherId === teacher.id);
    const distribution: Record<Score, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let total = 0;
    let last: number | null = null;
    for (const rating of ratings) {
      distribution[rating.score]++;
      total += rating.score;
      last = Math.max(last ?? 0, rating.submittedAt.getTime());
    }
    return {
      teacherId: teacher.id,
      teacherName: teacher.name,
      ratingCount: ratings.length,
      averageScore: ratings.length ? total / ratings.length : null,
      distribution,
      lastRatedAt: last === null ? null : new Date(last)
    };
  }
}

function paged<T>(sorted: T[], query: { page: number; pageSize: number }): Page<T> {
  const start = (query.page - 1) * query.pageSize;
  return { items: sorted.slice(start, start + query.pageSize), total: sorted.length };
}

function latency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}

type Compare<T> = (a: T, b: T) => number;

const byText = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' });
const byName: Compare<TeacherRatingSummary> = (a, b) => byText(a.teacherName, b.teacherName);

/** Teachers without a value (no ratings) sort last in both directions, then by name. */
function nullsLast(
  value: (summary: TeacherRatingSummary) => number | null,
  direction: 1 | -1
): Compare<TeacherRatingSummary> {
  return (a, b) => {
    const left = value(a);
    const right = value(b);
    if (left === null || right === null) {
      return left === right ? byName(a, b) : left === null ? 1 : -1;
    }
    return (left - right) * direction || byName(a, b);
  };
}

const average = (summary: TeacherRatingSummary) => summary.averageScore;
const lastRated = (summary: TeacherRatingSummary) => summary.lastRatedAt?.getTime() ?? null;
const byCount: Compare<TeacherRatingSummary> = (a, b) =>
  a.ratingCount - b.ratingCount || byName(a, b);

const teacherComparators: Readonly<Record<TeacherSort, Compare<TeacherRatingSummary>>> = {
  nameAsc: byName,
  nameDesc: (a, b) => byName(b, a),
  averageAsc: nullsLast(average, 1),
  averageDesc: nullsLast(average, -1),
  countAsc: byCount,
  countDesc: (a, b) => byCount(b, a),
  lastAsc: nullsLast(lastRated, 1),
  lastDesc: nullsLast(lastRated, -1)
};

const byDate: Compare<TeacherRating> = (a, b) =>
  a.submittedAt.getTime() - b.submittedAt.getTime() || a.id.localeCompare(b.id);
const newest: Compare<TeacherRating> = (a, b) => byDate(b, a);

// Equal scores show the newest first, in both directions.
const ratingComparators: Readonly<Record<RatingSort, Compare<TeacherRating>>> = {
  newest,
  oldest: byDate,
  highest: (a, b) => b.score - a.score || newest(a, b),
  lowest: (a, b) => a.score - b.score || newest(a, b)
};
