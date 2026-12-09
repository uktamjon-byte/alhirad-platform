import { Injectable } from '@angular/core';

import { createMockData, mockFailingSearch } from './groups.mock';
import {
  DuplicateGroupNameError,
  Group,
  GroupChanges,
  GroupListItem,
  GroupNotFoundError,
  GroupOptions,
  GroupPage,
  GroupSort,
  GroupsQuery,
  PersonRef,
  StudentSearch,
  StudentSearchResult
} from './groups.models';

// The Groups feature's only data access. Provided on the feature route, so the list, the group's
// page, and the form share it.
//
// MOCK: an in-memory store with simulated latency, including its own levels, teachers, and
// students. Its method shapes mirror a paged backend, so moving to HTTP changes only this file.
// It is NOT an API contract; see 09-groups.md.
@Injectable()
export class GroupsService {
  private readonly data = createMockData();
  private groups: Group[] = this.data.groups;
  private nextId = this.groups.length + 1;

  async list(query: GroupsQuery): Promise<GroupPage> {
    await latency();
    const search = query.search.trim().toLocaleLowerCase();
    if (search === mockFailingSearch) {
      throw new Error('Mock list failure');
    }
    const matches = this.groups
      .filter(
        (group) =>
          (!search || group.name.toLocaleLowerCase().includes(search)) &&
          (!query.level || group.level.id === query.level) &&
          (!query.teacher || group.teacher.id === query.teacher)
      )
      .map(toListItem);
    const sorted = matches.sort(comparators[query.sort]);
    const start = (query.page - 1) * query.pageSize;
    return { items: sorted.slice(start, start + query.pageSize), total: sorted.length };
  }

  async get(id: string): Promise<Group> {
    await latency();
    return this.find(id);
  }

  /** The levels in order and the teachers by name, for the list's filters and the form. */
  async options(): Promise<GroupOptions> {
    await latency();
    return {
      levels: [...this.data.levels].sort((a, b) => a.order - b.order),
      teachers: [...this.data.teachers].sort((a, b) => byText(a.name, b.name))
    };
  }

  async create(changes: GroupChanges): Promise<Group> {
    await latency();
    // Resolved first, so a rejected name doesn't use up an id.
    const fields = this.resolve(changes);
    const group: Group = { id: `group-${this.nextId++}`, ...fields, updatedAt: new Date() };
    this.groups = [...this.groups, group];
    return group;
  }

  async update(id: string, changes: GroupChanges): Promise<Group> {
    await latency();
    const updated: Group = { ...this.find(id), ...this.resolve(changes, id), updatedAt: new Date() };
    this.groups = this.groups.map((group) => (group.id === id ? updated : group));
    return updated;
  }

  /** Removes the group and its memberships; the students themselves are untouched. */
  async remove(id: string): Promise<void> {
    await latency();
    this.groups = this.groups.filter((group) => group.id !== id);
  }

  /**
   * Students by name, for the picker. Students in other groups are included, since a student may
   * be in several (user, 2026-12-07).
   */
  async searchStudents(query: StudentSearch): Promise<StudentSearchResult> {
    await latency();
    const search = query.search.trim().toLocaleLowerCase();
    if (search === mockFailingSearch) {
      throw new Error('Mock student search failure');
    }
    const excluded = new Set(query.excludeIds);
    const matches = this.data.students
      .filter((student) => !excluded.has(student.id))
      .filter((student) => !search || student.name.toLocaleLowerCase().includes(search))
      .sort((a, b) => byText(a.name, b.name));
    return { items: matches.slice(0, query.limit), total: matches.length };
  }

  private find(id: string): Group {
    const group = this.groups.find((candidate) => candidate.id === id);
    if (!group) {
      throw new GroupNotFoundError();
    }
    return group;
  }

  /** Checks the name and turns ids into the level, teacher, and students, as a backend would. */
  private resolve(changes: GroupChanges, ownId?: string): Omit<Group, 'id' | 'updatedAt'> {
    const name = changes.name.trim();
    const key = name.toLocaleLowerCase();
    if (this.groups.some((group) => group.id !== ownId && group.name.trim().toLocaleLowerCase() === key)) {
      throw new DuplicateGroupNameError();
    }
    const level = this.data.levels.find((candidate) => candidate.id === changes.levelId);
    const teacher = this.data.teachers.find((candidate) => candidate.id === changes.teacherId);
    if (!level || !teacher) {
      throw new Error('Unknown level or teacher');
    }
    const students = changes.studentIds
      .map((id) => this.data.students.find((student) => student.id === id))
      .filter((student): student is PersonRef => student !== undefined);
    return { name, description: changes.description.trim(), level, teacher, students };
  }
}

function toListItem({ students, ...group }: Group): GroupListItem {
  return { ...group, studentCount: students.length };
}

function latency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}

const byText = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });

type Compare = (a: GroupListItem, b: GroupListItem) => number;

const byGroupName: Compare = (a, b) => byText(a.name, b.name);
const byLevel: Compare = (a, b) => a.level.order - b.level.order || byGroupName(a, b);
const byStudents: Compare = (a, b) => a.studentCount - b.studentCount || byGroupName(a, b);
const byUpdated: Compare = (a, b) => a.updatedAt.getTime() - b.updatedAt.getTime() || byGroupName(a, b);

const comparators: Readonly<Record<GroupSort, Compare>> = {
  nameAsc: byGroupName,
  nameDesc: (a, b) => byGroupName(b, a),
  levelAsc: byLevel,
  levelDesc: (a, b) => byLevel(b, a),
  studentsAsc: byStudents,
  studentsDesc: (a, b) => byStudents(b, a),
  updatedAsc: byUpdated,
  updatedDesc: (a, b) => byUpdated(b, a)
};
