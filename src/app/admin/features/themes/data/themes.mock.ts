// MOCK DATA. Sample themes in English until a backend exists: topics (areas of life) first, then
// grammar points. Deleted together with ThemesService's
// in-memory store.

import { Theme, ThemeStatus } from './themes.models';

// For review only: searching for exactly this text makes the mock list fail, so the error state
// can be seen.
export const mockFailingSearch = 'error';

type Row = [title: string, description: string, explanation: string, status: ThemeStatus, daysAgo: number];

const rows: readonly Row[] = [
  [
    'Daily routines',
    'Talking about everyday activities and how often they happen.',
    'Students describe their own day from morning to evening.\nFocus on the present simple and adverbs of frequency: always, usually, sometimes, never.',
    'approved',
    41
  ],
  [
    'Family and friends',
    'Describing the people closest to you: relationships, appearance, and character.',
    'Start with family vocabulary, then move to adjectives for appearance and personality.\nStudents finish by introducing a friend to the group.',
    'approved',
    38
  ],
  [
    'Food and cooking',
    'Ordering food, describing dishes, and following a simple recipe.',
    'Countable and uncountable nouns with some, any, much, and many.\nA short role play in a café closes the lesson.',
    'approved',
    35
  ],
  [
    'Travel and holidays',
    'Planning a trip, booking a room, and telling the story of a past holiday.',
    'Past simple for finished trips, and going to for plans.\nUseful phrases for the airport, the hotel, and asking for directions.',
    'pending',
    3
  ],
  [
    'Shopping',
    'Buying clothes and everyday items, asking about prices and sizes.',
    '',
    'pending',
    2
  ],
  [
    'Health and the body',
    'Naming parts of the body, describing symptoms, and giving advice.',
    'Should and shouldn’t for advice.\nA doctor and patient dialogue is the main speaking task.',
    'approved',
    29
  ],
  [
    'Work and careers',
    'Talking about jobs, workplaces, and future career plans.',
    'Job vocabulary, then a mock job interview in pairs.',
    'rejected',
    12
  ],
  [
    'The weather',
    'Describing the weather and the seasons, and reading a forecast.',
    'Weather adjectives and it’s + adjective.\nStudents present a short forecast for their city.',
    'approved',
    26
  ],
  [
    'Hobbies and free time',
    'Sharing interests and inviting someone to do something together.',
    'Like, love, and hate + -ing.\nMaking, accepting, and refusing invitations.',
    'approved',
    22
  ],
  [
    'My home',
    'Describing rooms, furniture, and where things are.',
    'There is and there are, with prepositions of place.',
    'pending',
    1
  ],
  [
    'Technology in our lives',
    'Discussing how phones and the internet change the way we live and learn.',
    'An opinion essay plan: introduction, arguments for and against, conclusion.',
    'rejected',
    9
  ],
  [
    'The environment',
    'Talking about pollution, recycling, and what each of us can do.',
    'First conditional for consequences: If we recycle more, there will be less waste.',
    'approved',
    17
  ],
  [
    'Sports and games',
    'Talking about sports you play or watch, and explaining the rules of a game.',
    'Play, go, and do with sports.\nStudents explain the rules of a game from their country.',
    'approved',
    15
  ],
  [
    'City and countryside',
    'Comparing life in the city with life in a village.',
    'Comparative and superlative adjectives.',
    'pending',
    5
  ],
  [
    'Festivals and celebrations',
    'Describing holidays and traditions, and how families celebrate them.',
    'Vocabulary for celebrations, then a short presentation about a favourite holiday.',
    'approved',
    7
  ]
];

const grammarRows: readonly Row[] = [
  [
    'Present simple',
    'Facts, habits, and routines: I work, she works.',
    'Form: base verb, with -s or -es for he, she, and it.\nQuestions and negatives use do and does.\nCommon mistake: “She work every day.”',
    'approved',
    33
  ],
  [
    'Past simple',
    'Finished actions at a known time in the past.',
    'Regular verbs add -ed; irregular verbs must be learned: go → went, see → saw.\nQuestions and negatives use did with the base verb.',
    'approved',
    27
  ],
  [
    'Present continuous',
    'Actions happening now, and temporary situations.',
    'Form: am, is, or are + verb-ing.\nContrast with the present simple: I usually walk, but today I’m taking the bus.',
    'pending',
    4
  ],
  [
    'Future with going to',
    'Plans and intentions, and predictions based on what we can see.',
    'Form: am, is, or are + going to + base verb.',
    'approved',
    20
  ],
  [
    'Comparatives and superlatives',
    'Comparing two or more people, places, and things.',
    'Short adjectives add -er and -est; long ones use more and most.\nIrregular forms: good, better, best; bad, worse, worst.',
    'rejected',
    11
  ],
  [
    'Countable and uncountable nouns',
    'Using a, some, any, much, and many correctly.',
    '',
    'pending',
    6
  ]
];

export function createMockThemes(): Theme[] {
  const day = 24 * 60 * 60 * 1000;
  const all = [
    ...rows.map((row) => ({ row, category: 'topic' as const })),
    ...grammarRows.map((row) => ({ row, category: 'grammar' as const }))
  ];
  return all.map(({ row: [title, description, explanation, status, daysAgo], category }, index) => ({
    id: `theme-${index + 1}`,
    title,
    category,
    description,
    explanation,
    status,
    updatedAt: new Date(Date.now() - daysAgo * day)
  }));
}
