import { Injectable } from '@angular/core';

import { GroupRecord, TeacherRecord, createMockData, mockFailingSearch } from './teachers.mock';
import {
  AssignableGroup,
  DuplicateTeacherEmailError,
  GroupSearch,
  GroupSearchResult,
  LevelRef,
  Teacher,
  TeacherChanges,
  TeacherHasGroupsError,
  TeacherNotFoundError,
  TeacherOptions,
  TeacherPage,
  TeacherSort,
  TeachersQuery
} from './teachers.models';

// The Teachers feature's only data access. Provided on the feature route, so the list, the
// profile, and the form share it.
//
// MOCK: an in-memory store with simulated latency. Its method shapes mirror a paged backend, so
// moving to HTTP changes only this file. It is NOT an API contract; see 12-teachers.md.
@Injectable()
export class TeachersService {
  private readonly data = createMockData();
  private teachers: TeacherRecord[] = this.data.teachers;
  private groups: GroupRecord[] = this.data.groups;
  private nextId = this.teachers.length + 1;

  async list(query: TeachersQuery): Promise<TeacherPage> {
    await latency();
    const search = query.search.trim().toLocaleLowerCase();
    if (search === mockFailingSearch) {
      throw new Error('Mock list failure');
    }
    const matches = this.teachers
      .map((record) => this.toTeacher(record))
      .filter(
        (teacher) =>
          (!search ||
            teacher.name.toLocaleLowerCase().includes(search) ||
            teacher.email.toLocaleLowerCase().includes(search)) &&
          (!query.level || teacher.levels.some((level) => level.id === query.level)) &&
          (query.groups === 'all' || teacher.groups.length === 0)
      );
    const sorted = matches.sort(comparators[query.sort]);
    const start = (query.page - 1) * query.pageSize;
    return { items: sorted.slice(start, start + query.pageSize), total: sorted.length };
  }

  async get(id: string): Promise<Teacher> {
    await latency();
    return this.toTeacher(this.find(id));
  }

  /** The levels in order, for the list's filter. */
  async options(): Promise<TeacherOptions> {
    await latency();
    return { levels: [...this.data.levels].sort((a, b) => a.order - b.order) };
  }

  async create(changes: TeacherChanges): Promise<Teacher> {
    await latency();
    // Checked first, so a rejected email doesn't use up an id.
    const fields = this.resolve(changes);
    const now = new Date();
    const record: TeacherRecord = { id: `teacher-${this.nextId++}`, ...fields, createdAt: now, updatedAt: now };
    this.teachers = [...this.teachers, record];
    this.assign(record.id, changes.groupIds);
    return this.toTeacher(record);
  }

  async update(id: string, changes: TeacherChanges): Promise<Teacher> {
    await latency();
    const current = this.find(id);
    const record: TeacherRecord = { ...current, ...this.resolve(changes, id), updatedAt: new Date() };
    this.teachers = this.teachers.map((teacher) => (teacher.id === id ? record : teacher));
    this.assign(id, changes.groupIds);
    return this.toTeacher(record);
  }

  /** Groups by name, for the picker, each with its current teacher and student count. */
  async searchGroups(query: GroupSearch): Promise<GroupSearchResult> {
    await latency();
    const search = query.search.trim().toLocaleLowerCase();
    if (search === mockFailingSearch) {
      throw new Error('Mock group search failure');
    }
    const excluded = new Set(query.excludeIds);
    const matches = this.groups
      .filter((group) => !excluded.has(group.id))
      .filter((group) => !search || group.name.toLocaleLowerCase().includes(search))
      .map((group) => this.toAssignable(group))
      .sort((a, b) => byText(a.name, b.name));
    return { items: matches.slice(0, query.limit), total: matches.length };
  }

  /**
   * Removes the teacher. Refused while they lead a group, because every group needs exactly one
   * teacher (D2, §B.6). Their ratings belong to Teacher Ratings and aren't touched here.
   */
  async remove(id: string): Promise<void> {
    await latency();
    this.find(id);
    if (this.groups.some((group) => group.teacherId === id)) {
      throw new TeacherHasGroupsError();
    }
    this.teachers = this.teachers.filter((teacher) => teacher.id !== id);
  }

  private find(id: string): TeacherRecord {
    const record = this.teachers.find((candidate) => candidate.id === id);
    if (!record) {
      throw new TeacherNotFoundError();
    }
    return record;
  }

  /** Trims the fields and checks the email is unique, ignoring case, as a backend would (D1). */
  private resolve(changes: TeacherChanges, ownId?: string): Pick<TeacherRecord, 'name' | 'email'> {
    const email = changes.email.trim();
    const key = email.toLocaleLowerCase();
    if (this.teachers.some((teacher) => teacher.id !== ownId && teacher.email.toLocaleLowerCase() === key)) {
      throw new DuplicateTeacherEmailError();
    }
    return { name: changes.name.trim(), email };
  }

  /**
   * Makes the teacher lead these groups, moving each from its current teacher (D4). Groups the
   * teacher already leads and that aren't listed stay theirs: a group always needs a teacher, so it
   * changes teacher only when another teacher takes it. Unknown ids are ignored.
   */
  private assign(teacherId: string, groupIds: readonly string[]): void {
    const wanted = new Set(groupIds);
    this.groups = this.groups.map((group) =>
      wanted.has(group.id) && group.teacherId !== teacherId ? { ...group, teacherId } : group
    );
  }

  private toAssignable(group: GroupRecord): AssignableGroup {
    const teacher = this.teachers.find((candidate) => candidate.id === group.teacherId);
    return {
      id: group.id,
      name: group.name,
      level: group.level,
      studentCount: group.studentIds.length,
      teacher: { id: group.teacherId, name: teacher?.name ?? '' }
    };
  }

  /** Adds the teacher's groups, and what derives from them and from ratings, as a backend would. */
  private toTeacher(record: TeacherRecord): Teacher {
    const own = this.groups.filter((group) => group.teacherId === record.id);
    const groups = own
      .map(({ id, name, level, studentIds }) => ({ id, name, level, studentCount: studentIds.length }))
      .sort((a, b) => byText(a.name, b.name));
    const levels = [...new Map(own.map((group) => [group.level.id, group.level])).values()].sort(
      (a: LevelRef, b: LevelRef) => a.order - b.order
    );
    const studentCount = new Set(own.flatMap((group) => group.studentIds)).size;
    const rating = this.data.ratings.get(record.id) ?? { averageScore: null, ratingCount: 0 };
    return { ...record, groups, levels, studentCount, rating };
  }
}

function latency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}

const byText = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });

type Compare = (a: Teacher, b: Teacher) => number;

const byTeacherName: Compare = (a, b) => byText(a.name, b.name);
const byGroups: Compare = (a, b) => a.groups.length - b.groups.length || byTeacherName(a, b);
const byStudents: Compare = (a, b) => a.studentCount - b.studentCount || byTeacherName(a, b);
const byAdded: Compare = (a, b) => a.createdAt.getTime() - b.createdAt.getTime() || byTeacherName(a, b);

/** Teachers without ratings sort last in both directions, as on Teacher Ratings. */
function byRating(direction: 1 | -1): Compare {
  return (a, b) => {
    const left = a.rating.averageScore;
    const right = b.rating.averageScore;
    if (left === null || right === null) {
      return left === right ? byTeacherName(a, b) : left === null ? 1 : -1;
    }
    return (left - right) * direction || byTeacherName(a, b);
  };
}

const comparators: Readonly<Record<TeacherSort, Compare>> = {
  nameAsc: byTeacherName,
  nameDesc: (a, b) => byTeacherName(b, a),
  groupsAsc: byGroups,
  groupsDesc: (a, b) => byGroups(b, a),
  studentsAsc: byStudents,
  studentsDesc: (a, b) => byStudents(b, a),
  ratingAsc: byRating(1),
  ratingDesc: byRating(-1),
  addedAsc: byAdded,
  addedDesc: (a, b) => byAdded(b, a)
};
