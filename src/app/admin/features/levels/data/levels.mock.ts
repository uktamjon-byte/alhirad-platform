// MOCK DATA. Sample levels shaped like CEFR until a backend exists. The real initial levels are an
// open question (06-levels.md → Dependencies). Deleted together with LevelsService's in-memory store.

import { Level } from './levels.models';

// For review only: searching for exactly this text makes the mock list fail, so the error state
// can be seen.
export const mockFailingSearch = 'error';

type Row = [code: string, name: string, description: string, daysAgo: number];

const rows: readonly Row[] = [
  ['A1', 'Beginner', 'Understands and uses familiar everyday expressions and very basic phrases.', 42],
  ['A2', 'Elementary', 'Communicates in simple, routine tasks on familiar topics.', 40],
  ['B1', 'Intermediate', 'Deals with most situations while travelling and describes experiences.', 31],
  ['B2', 'Upper-intermediate', 'Interacts fluently with native speakers and writes detailed texts.', 18],
  ['C1', 'Advanced', 'Uses language flexibly for social, academic, and professional purposes.', 9],
  ['C2', 'Proficiency', 'Understands virtually everything heard or read, and expresses ideas precisely.', 2]
];

export function createMockLevels(): Level[] {
  const day = 24 * 60 * 60 * 1000;
  return rows.map(([code, name, description, daysAgo], index) => ({
    id: `level-${index + 1}`,
    code,
    name,
    description,
    order: index + 1,
    updatedAt: new Date(Date.now() - daysAgo * day)
  }));
}
