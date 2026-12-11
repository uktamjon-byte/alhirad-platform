// MOCK DATA. Sample students until a backend exists. Deleted together with StudentsService's
// in-memory store. Names and emails are English samples; entered data isn't translated.
//
// Decided (user, 2026-12-09, D5): the students, groups, levels, and teachers come from the Groups
// feature's seed function, read-only, so both pages show the same people and memberships on load.
// Each feature keeps its own copy afterwards, so a change on one page doesn't show on the other
// until a backend exists.

import { createMockData as createGroupsMockData } from '../../groups/data/groups.mock';
import { LevelRef, PersonRef } from './students.models';

// For review only: searching for exactly this text makes the mock list fail, so the error state
// can be seen.
export const mockFailingSearch = 'error';

export interface StudentRecord {
  id: string;
  name: string;
  email: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface GroupRecord {
  id: string;
  name: string;
  level: LevelRef;
  teacher: PersonRef;
  studentIds: string[];
}

export interface MockData {
  students: StudentRecord[];
  groups: GroupRecord[];
  levels: LevelRef[];
  teachers: PersonRef[];
}

export function createMockData(): MockData {
  const seed = createGroupsMockData();
  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();

  // Fixed formulas rather than random numbers, so reloads match. Every sixth student has no email.
  const students = seed.students.map(({ id, name }, index): StudentRecord => {
    const addedDaysAgo = 20 + ((index * 53) % 400);
    const editedDaysAgo = (index * 17) % addedDaysAgo;
    return {
      id,
      name,
      email: index % 6 === 5 ? null : `${name.toLocaleLowerCase().replace(/\s+/g, '.')}@example.com`,
      createdAt: new Date(now - addedDaysAgo * day),
      updatedAt: new Date(now - editedDaysAgo * day)
    };
  });

  const groups = seed.groups.map(
    (group): GroupRecord => ({
      id: group.id,
      name: group.name,
      level: group.level,
      teacher: group.teacher,
      studentIds: group.students.map((student) => student.id)
    })
  );

  return { students, groups, levels: seed.levels, teachers: seed.teachers };
}
