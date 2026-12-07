// MOCK DATA. Sample teachers, students, and ratings until a backend exists. Deleted together with
// TeacherRatingsService's in-memory store. Names are English samples; comments are user data and
// aren't translated.

import { PersonRef, Score, TeacherRating } from './teacher-ratings.models';

// For review only: searching for exactly this text makes the mock teacher list fail, so the error
// state can be seen.
export const mockFailingSearch = 'error';

const teacherNames = [
  'Amelia Hart',
  'Benjamin Cole',
  'Charlotte Reed',
  'Daniel Brooks',
  'Eleanor Grant',
  'Felix Turner',
  'Grace Holloway',
  'Henry Walsh',
  'Isabel Moore',
  'Jack Fletcher',
  'Lucy Bennett',
  'Matthew Price',
  'Nora Sullivan',
  'Oliver Hayes',
  'Sophie Lambert'
];

// These two have no ratings, so that state can be seen.
const unratedTeachers = new Set(['Felix Turner', 'Nora Sullivan']);

const studentNames = [
  'Adam Clarke', 'Alice Ward', 'Ben Foster', 'Chloe Morgan', 'David Lee', 'Ella Shaw',
  'Ethan Wright', 'Freya Hunt', 'George King', 'Hannah Bell', 'Harry Fox', 'Isla Cooper',
  'Jacob Hill', 'Jessica Kay', 'Leo Marsh', 'Lily Evans', 'Logan Price', 'Maya Collins',
  'Max Dean', 'Mia Russell', 'Noah Bailey', 'Olivia Stone', 'Owen Black', 'Poppy Hale',
  'Ryan Doyle', 'Ruby Lane', 'Sam Webb', 'Sara Mills', 'Thomas Ross', 'Zoe Carter',
  'Aaron Fry', 'Amy Nash', 'Caleb Pope', 'Daisy Frost', 'Dylan Rowe', 'Emily Barker',
  'Finn Sharp', 'Holly Graves', 'Jake Wells', 'Megan Lowe'
];

const comments: Readonly<Record<'good' | 'mixed' | 'poor', readonly string[]>> = {
  good: [
    'Clear explanations and lots of speaking practice.',
    'The lesson was well organized and easy to follow.',
    'Very patient when I made mistakes.\nI finally understand the past perfect.',
    'Great examples from real life.',
    'Interesting topic and useful vocabulary.',
    'Always answers our questions carefully.'
  ],
  mixed: [
    'Good lesson, but the pace was a little fast.',
    'Useful material, though we needed more practice time.',
    'The homework instructions were not very clear.',
    'Some parts were interesting, some were too easy.'
  ],
  poor: [
    'The lesson started late and we did not finish the topic.',
    'Hard to follow the explanations today.',
    'Too much reading aloud and not enough discussion.',
    'I did not get feedback on my homework.'
  ]
};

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
  teachers: PersonRef[];
  ratings: TeacherRating[];
}

export function createMockData(): MockData {
  const random = seededRandom(20261205);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;
  const now = Date.now();

  const teachers = teacherNames.map((name, index) => ({ id: `teacher-${index + 1}`, name }));
  const students = studentNames.map((name, index) => ({ id: `student-${index + 1}`, name }));
  const ratings: TeacherRating[] = [];

  for (const teacher of teachers) {
    if (unratedTeachers.has(teacher.name)) {
      continue;
    }
    const count = 3 + Math.floor(random() * 38);
    // How students tend to rate this teacher, so averages differ between teachers.
    const tendency = 2.6 + random() * 2.2;
    const lessons = Array.from({ length: 12 }, (_, index) => ({
      id: `${teacher.id}-lesson-${index + 1}`,
      at: now - (3 + index * 9 + Math.floor(random() * 5)) * day
    }));
    // A student rates a lesson at most once.
    const rated = new Set<string>();

    while (rated.size < count) {
      const lesson = pick(lessons);
      const student = pick(students);
      const key = `${lesson.id}/${student.id}`;
      if (rated.has(key)) {
        continue;
      }
      rated.add(key);

      const score = Math.min(5, Math.max(1, Math.round(tendency + (random() - 0.5) * 3))) as Score;
      const tone = score >= 4 ? 'good' : score === 3 ? 'mixed' : 'poor';
      const submittedAt = lesson.at + (1 + random() * 36) * hour;
      const edited = random() < 0.1;

      ratings.push({
        id: `rating-${ratings.length + 1}`,
        teacherId: teacher.id,
        student,
        lessonId: lesson.id,
        source: 'student',
        score,
        comment: random() < 0.67 ? pick(comments[tone]) : '',
        submittedAt: new Date(submittedAt),
        updatedAt: edited ? new Date(Math.min(now, submittedAt + (1 + random() * 5) * day)) : null
      });
    }
  }

  return { teachers, ratings };
}
