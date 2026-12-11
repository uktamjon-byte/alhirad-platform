import { Injectable } from '@angular/core';

import { GroupRecord, StudentRecord, createMockData, mockFailingSearch } from './students.mock';
import {
  DuplicateStudentEmailError,
  GroupSearch,
  GroupSearchResult,
  LevelRef,
  PersonRef,
  Student,
  StudentChanges,
  StudentGroup,
  StudentNotFoundError,
  StudentOptions,
  StudentPage,
  StudentSort,
  StudentsQuery,
  noGroup
} from './students.models';

// The Students feature's only data access. Provided on the feature route, so the list, the
// profile, and the form share it.
//
// MOCK: an in-memory store with simulated latency. Its method shapes mirror a paged backend, so
// moving to HTTP changes only this file. It is NOT an API contract; see 11-students.md.
@Injectable()
export class StudentsService {
  private readonly data = createMockData();
  private students: StudentRecord[] = this.data.students;
  private groups: GroupRecord[] = this.data.groups;
  private nextId = this.students.length + 1;

  async list(query: StudentsQuery): Promise<StudentPage> {
    await latency();
    const search = query.search.trim().toLocaleLowerCase();
    if (search === mockFailingSearch) {
      throw new Error('Mock list failure');
    }
    const matches = this.students
      .map((record) => this.toStudent(record))
      .filter(
        (student) =>
          (!search ||
            student.name.toLocaleLowerCase().includes(search) ||
            (student.email ?? '').toLocaleLowerCase().includes(search)) &&
          matchesGroup(student, query.group) &&
          (!query.level || student.levels.some((level) => level.id === query.level)) &&
          (!query.teacher || student.teachers.some((teacher) => teacher.id === query.teacher))
      );
    const sorted = matches.sort(comparators[query.sort]);
    const start = (query.page - 1) * query.pageSize;
    return { items: sorted.slice(start, start + query.pageSize), total: sorted.length };
  }

  async get(id: string): Promise<Student> {
    await latency();
    return this.toStudent(this.find(id));
  }

  /** Groups by name, levels in order, and teachers by name, for the list's filters. */
  async options(): Promise<StudentOptions> {
    await latency();
    return {
      groups: this.groups.map(({ id, name }) => ({ id, name })).sort((a, b) => byText(a.name, b.name)),
      levels: [...this.data.levels].sort((a, b) => a.order - b.order),
      teachers: [...this.data.teachers].sort((a, b) => byText(a.name, b.name))
    };
  }

  async create(changes: StudentChanges): Promise<Student> {
    await latency();
    // Checked first, so a rejected email doesn't use up an id.
    const fields = this.resolve(changes);
    const now = new Date();
    const record: StudentRecord = { id: `student-${this.nextId++}`, ...fields, createdAt: now, updatedAt: now };
    this.students = [...this.students, record];
    this.setMemberships(record.id, changes.groupIds);
    return this.toStudent(record);
  }

  async update(id: string, changes: StudentChanges): Promise<Student> {
    await latency();
    const current = this.find(id);
    const record: StudentRecord = { ...current, ...this.resolve(changes, id), updatedAt: new Date() };
    this.students = this.students.map((student) => (student.id === id ? record : student));
    this.setMemberships(id, changes.groupIds);
    return this.toStudent(record);
  }

  /**
   * Groups by name, for the picker, with their level and teacher. A student may be in any number
   * of groups (§B.6).
   */
  async searchGroups(query: GroupSearch): Promise<GroupSearchResult> {
    await latency();
    const search = query.search.trim().toLocaleLowerCase();
    if (search === mockFailingSearch) {
      throw new Error('Mock group search failure');
    }
    const excluded = new Set(query.excludeIds);
    const matches: StudentGroup[] = this.groups
      .filter((group) => !excluded.has(group.id))
      .filter((group) => !search || group.name.toLocaleLowerCase().includes(search))
      .map(({ id, name, level, teacher }) => ({ id, name, level, teacher }))
      .sort((a, b) => byText(a.name, b.name));
    return { items: matches.slice(0, query.limit), total: matches.length };
  }

  /** Removes the student and their memberships; the groups themselves stay (D6). */
  async remove(id: string): Promise<void> {
    await latency();
    this.students = this.students.filter((student) => student.id !== id);
    this.groups = this.groups.map((group) =>
      group.studentIds.includes(id)
        ? { ...group, studentIds: group.studentIds.filter((studentId) => studentId !== id) }
        : group
    );
  }

  private find(id: string): StudentRecord {
    const record = this.students.find((candidate) => candidate.id === id);
    if (!record) {
      throw new StudentNotFoundError();
    }
    return record;
  }

  /** Trims the fields and checks the email is unique, ignoring case, as a backend would (D1). */
  private resolve(changes: StudentChanges, ownId?: string): Pick<StudentRecord, 'name' | 'email'> {
    const email = changes.email.trim() || null;
    const key = email?.toLocaleLowerCase();
    if (key && this.students.some((student) => student.id !== ownId && student.email?.toLocaleLowerCase() === key)) {
      throw new DuplicateStudentEmailError();
    }
    return { name: changes.name.trim(), email };
  }

  /** Makes the student a member of exactly these groups. Unknown ids are ignored. */
  private setMemberships(studentId: string, groupIds: readonly string[]): void {
    const wanted = new Set(groupIds);
    this.groups = this.groups.map((group) => {
      const member = group.studentIds.includes(studentId);
      if (wanted.has(group.id) && !member) {
        return { ...group, studentIds: [...group.studentIds, studentId] };
      }
      if (!wanted.has(group.id) && member) {
        return { ...group, studentIds: group.studentIds.filter((id) => id !== studentId) };
      }
      return group;
    });
  }

  /** Adds the student's groups, and the levels and teachers derived from them, as a backend would. */
  private toStudent(record: StudentRecord): Student {
    const groups = this.groups
      .filter((group) => group.studentIds.includes(record.id))
      .map(({ id, name, level, teacher }) => ({ id, name, level, teacher }))
      .sort((a, b) => byText(a.name, b.name));
    const levels = distinct(groups.map((group) => group.level)).sort(
      (a: LevelRef, b: LevelRef) => a.order - b.order
    );
    const teachers = distinct(groups.map((group) => group.teacher)).sort((a: PersonRef, b: PersonRef) =>
      byText(a.name, b.name)
    );
    return { ...record, groups, levels, teachers };
  }
}

function matchesGroup(student: Student, group: string | null): boolean {
  if (!group) {
    return true;
  }
  return group === noGroup
    ? student.groups.length === 0
    : student.groups.some((candidate) => candidate.id === group);
}

function distinct<T extends { id: string }>(items: readonly T[]): T[] {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

function latency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}

const byText = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });

type Compare = (a: Student, b: Student) => number;

const byStudentName: Compare = (a, b) => byText(a.name, b.name);
const byGroups: Compare = (a, b) => a.groups.length - b.groups.length || byStudentName(a, b);
const byAdded: Compare = (a, b) => a.createdAt.getTime() - b.createdAt.getTime() || byStudentName(a, b);

const comparators: Readonly<Record<StudentSort, Compare>> = {
  nameAsc: byStudentName,
  nameDesc: (a, b) => byStudentName(b, a),
  groupsAsc: byGroups,
  groupsDesc: (a, b) => byGroups(b, a),
  addedAsc: byAdded,
  addedDesc: (a, b) => byAdded(b, a)
};
