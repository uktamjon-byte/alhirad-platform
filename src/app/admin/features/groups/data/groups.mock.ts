// MOCK DATA. Sample levels, teachers, students, and groups until a backend exists. Deleted together
// with GroupsService's in-memory store. Names and descriptions are English samples; entered data
// isn't translated.

import { Group, LevelRef, PersonRef } from './groups.models';

// For review only: searching for exactly this text makes the mock list fail, so the error state
// can be seen.
export const mockFailingSearch = 'error';

// A copy of the Levels feature's seed (06-levels.md), with the same ids, so both features show the
// same six levels until they read them from one backend.
const levels: readonly LevelRef[] = [
  { id: 'level-1', code: 'A1', name: 'Beginner', order: 1 },
  { id: 'level-2', code: 'A2', name: 'Elementary', order: 2 },
  { id: 'level-3', code: 'B1', name: 'Intermediate', order: 3 },
  { id: 'level-4', code: 'B2', name: 'Upper-intermediate', order: 4 },
  { id: 'level-5', code: 'C1', name: 'Advanced', order: 5 },
  { id: 'level-6', code: 'C2', name: 'Proficiency', order: 6 }
];

const teacherNames = [
  'Amelia Hart', 'Benjamin Cole', 'Charlotte Reed', 'Daniel Brooks', 'Eleanor Grant',
  'Felix Turner', 'Grace Holloway', 'Henry Walsh', 'Isabel Moore', 'Jack Fletcher',
  'Lucy Bennett', 'Matthew Price', 'Nora Sullivan', 'Oliver Hayes', 'Sophie Lambert'
];

const studentNames = [
  'Adam Clarke', 'Alice Ward', 'Ben Foster', 'Chloe Morgan', 'David Lee', 'Ella Shaw',
  'Ethan Wright', 'Freya Hunt', 'George King', 'Hannah Bell', 'Harry Fox', 'Isla Cooper',
  'Jacob Hill', 'Jessica Kay', 'Leo Marsh', 'Lily Evans', 'Logan Price', 'Maya Collins',
  'Max Dean', 'Mia Russell', 'Noah Bailey', 'Olivia Stone', 'Owen Black', 'Poppy Hale',
  'Ryan Doyle', 'Ruby Lane', 'Sam Webb', 'Sara Mills', 'Thomas Ross', 'Zoe Carter',
  'Aaron Fry', 'Amy Nash', 'Caleb Pope', 'Daisy Frost', 'Dylan Rowe', 'Emily Barker',
  'Finn Sharp', 'Holly Graves', 'Jake Wells', 'Megan Lowe', 'Nathan Burke', 'Phoebe Dale',
  'Reuben Cross', 'Scarlett Hope', 'Toby Grey', 'Violet Shore', 'William Ash', 'Yasmin Hart',
  'Alfie Drake', 'Bella Moss', 'Connor Reid', 'Darcy Vale', 'Elliot Penn', 'Faye Sutton',
  'Gabriel Lyon', 'Harriet Cole', 'Isaac Bond', 'Jasmine Fry', 'Kian Ellis', 'Layla Quinn'
];

type Row = [name: string, level: string, teacher: number, description: string, size: number, daysAgo: number];

const rows: readonly Row[] = [
  ['Morning Starters', 'A1', 0, 'Weekday mornings for complete beginners.\nFocus on everyday phrases.', 14, 3],
  ['Evening Basics', 'A1', 3, '', 18, 12],
  ['Teen Explorers', 'A2', 6, 'Teenagers building confidence with short conversations.', 12, 6],
  ['Weekend Elementary', 'A2', 10, 'Saturday and Sunday sessions for working adults.', 9, 20],
  ['Conversation Club', 'B1', 1, 'Speaking practice on topics students choose each week.', 20, 1],
  ['Business English I', 'B1', 4, 'Emails, meetings, and presentations at work.', 11, 15],
  ['Intermediate Evening', 'B1', 7, '', 16, 28],
  ['Exam Preparation', 'B2', 2, 'Practice papers and strategies for international exams.', 13, 4],
  ['Upper Intermediate Plus', 'B2', 8, 'Longer texts, debate, and academic writing.', 10, 9],
  ['Advanced Discussion', 'C1', 9, 'Current events and nuanced argument.', 8, 7],
  ['Academic Writing', 'C1', 11, 'Essays and research summaries for university applicants.', 6, 35],
  ['Proficiency Seminar', 'C2', 13, 'Literature, idiom, and precise expression.', 5, 2],
  ['New Intake — January', 'A1', 14, 'Students joining next month. Add them as they enrol.', 0, 0],
  ['Pronunciation Workshop', 'A2', 0, 'Sounds, stress, and intonation for elementary learners.', 7, 45]
];

// A small seeded generator (mulberry32), so every reload shows the same sample data.
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface MockData {
  levels: LevelRef[];
  teachers: PersonRef[];
  students: PersonRef[];
  groups: Group[];
}

export function createMockData(): MockData {
  const random = seededRandom(9);
  const day = 24 * 60 * 60 * 1000;
  const teachers = teacherNames.map((name, index) => ({ id: `teacher-${index + 1}`, name }));
  const students = studentNames.map((name, index) => ({ id: `student-${index + 1}`, name }));

  // Each group draws its members from all students independently, so some students end up in
  // more than one group, as allowed (user, 2026-12-07).
  const groups = rows.map(([name, levelCode, teacher, description, size, daysAgo], index): Group => {
    const pool = [...students];
    const members: PersonRef[] = [];
    while (members.length < size) {
      members.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
    }
    return {
      id: `group-${index + 1}`,
      name,
      description,
      level: levels.find((level) => level.code === levelCode)!,
      teacher: teachers[teacher],
      students: members,
      updatedAt: new Date(Date.now() - daysAgo * day - Math.floor(random() * day))
    };
  });

  return { levels: [...levels], teachers, students, groups };
}
