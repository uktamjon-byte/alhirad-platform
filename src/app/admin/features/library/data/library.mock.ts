// MOCK DATA. Invented sample materials for the Library until a backend exists. The titles are made
// up; they name no real publication. Deleted together with LibraryService's in-memory store.

import { extensionOf, familyOf } from './library-options';
import { CategoryId, Material } from './library.models';

// For review only: searching for exactly this text makes the mock list fail, so the error state
// can be seen.
export const mockFailingSearch = 'error';

// For review only: uploading a file whose name contains this text fails part-way, so the failure
// and Retry path can be seen.
export const mockFailingFileName = 'fail';

type Row = [title: string, fileName: string, category: CategoryId, sizeKb: number, daysAgo: number];

const rows: readonly Row[] = [
  ['General English A1 — Student’s Book', 'general-english-a1-students-book.pdf', 'textbooks', 48_200, 3],
  ['General English A1 — Workbook', 'general-english-a1-workbook.pdf', 'workbooks', 21_400, 3],
  ['General English A2 — Student’s Book', 'general-english-a2-students-book.pdf', 'textbooks', 52_900, 9],
  ['General English A2 — Workbook', 'general-english-a2-workbook.pdf', 'workbooks', 19_800, 9],
  ['General English B1 — Student’s Book', 'general-english-b1-students-book.pdf', 'textbooks', 61_300, 21],
  ['Everyday Grammar in Use, Intermediate', 'everyday-grammar-intermediate.pdf', 'reference', 34_700, 34],
  ['Phrasal Verbs Pocket Guide', 'phrasal-verbs-pocket-guide.epub', 'reference', 2_150, 40],
  ['Short Stories for B1 Readers', 'short-stories-b1.epub', 'readers', 3_480, 47],
  ['The Lighthouse Keeper — Graded Reader A2', 'lighthouse-keeper-a2.epub', 'readers', 1_920, 55],
  ['IELTS Writing Task 2 — Model Essays', 'ielts-writing-task2-model-essays.docx', 'reference', 640, 61],
  ['IELTS Speaking Part 1 — Question Bank', 'ielts-speaking-part1-questions.docx', 'workbooks', 310, 63],
  ['Unit 4 Lesson Plan — Past Simple', 'unit4-lesson-plan-past-simple.docx', 'other', 96, 70],
  ['Present Perfect vs Past Simple', 'present-perfect-vs-past-simple.pptx', 'presentations', 8_900, 72],
  ['Introducing Yourself — Speaking Warm-up', 'introducing-yourself-warmup.pptx', 'presentations', 5_600, 80],
  ['Irregular Verbs Table', 'irregular-verbs-table.xlsx', 'reference', 84, 85],
  ['Vocabulary Tracker — Level B1', 'vocabulary-tracker-b1.xlsx', 'workbooks', 142, 92],
  ['JavaScript Basics — Course Book', 'javascript-basics-course-book.pdf', 'textbooks', 27_600, 101],
  ['JavaScript Basics — Exercises', 'javascript-basics-exercises.pdf', 'workbooks', 6_300, 101],
  ['Functions and Scope in JavaScript', 'functions-and-scope.pptx', 'presentations', 12_400, 115],
  ['DOM Events Cheat Sheet', 'dom-events-cheat-sheet.pdf', 'reference', 880, 128],
  ['HTML & CSS Fundamentals', 'html-css-fundamentals.pdf', 'textbooks', 39_100, 140],
  ['Git for Beginners — Slides', 'git-for-beginners.pptx', 'presentations', 15_700, 152],
  ['Учебник русского языка для начинающих', 'russkiy-yazyk-nachalnyy-uroven.pdf', 'textbooks', 44_800, 160],
  ['Рабочая тетрадь по грамматике, часть 1', 'rabochaya-tetrad-grammatika-1.pdf', 'workbooks', 17_200, 171],
  ['Рассказы для чтения, уровень A2', 'rasskazy-dlya-chteniya-a2.epub', 'readers', 2_760, 185],
  ['Падежи русского языка — таблица', 'padezhi-tablitsa.xlsx', 'reference', 58, 196],
  ['Глаголы движения — презентация', 'glagoly-dvizheniya.pptx', 'presentations', 9_850, 210],
  ['Математика, 5-й класс — задачник', 'matematika-5-klass-zadachnik.pdf', 'workbooks', 23_900, 224],
  ['Китоби дарсии забони англисӣ, сатҳи A1', 'kitobi-darsii-angilisi-a1.pdf', 'textbooks', 41_300, 240],
  ['Луғати мавзӯӣ: Оила ва хона', 'lughati-mavzui-oila.docx', 'reference', 275, 256],
  ['Ҳикояҳо барои хониш, сатҳи A2', 'hikoyaho-baroi-khonish-a2.epub', 'readers', 2_310, 270],
  ['Машқҳои грамматикӣ, қисми 2', 'mashqhoi-grammatiki-2.pdf', 'workbooks', 12_650, 289],
  ['Инглиз тили дарслиги, B1 даража', 'ingliz-tili-darsligi-b1.pdf', 'textbooks', 57_400, 305],
  ['Сўз бойлиги жадвали, A2', 'soz-boyligi-jadvali-a2.xlsx', 'workbooks', 96, 322],
  ['Ҳикоялар тўплами, B1 даража', 'hikoyalar-toplami-b1.epub', 'readers', 3_920, 340],
  ['Taqdimot: Kelasi zamon', 'kelasi-zamon-taqdimot.pptx', 'presentations', 7_300, 361],
  ['Course Syllabus 2025–2026', 'course-syllabus-2025-2026.docx', 'other', 180, 380],
  ['Placement Test — Answer Key', 'placement-test-answer-key.pdf', 'other', 1_240, 410],
  ['Attendance Template', 'attendance-template.ods', 'other', 36, 450],
  ['Teacher’s Guide — General English A1', 'general-english-a1-teachers-guide.pdf', 'reference', 97_300, 530]
];

const day = 24 * 60 * 60 * 1000;


export function createMockMaterials(now = Date.now()): Material[] {
  return rows.map(([title, fileName, category, sizeKb, daysAgo], index) => {
    const extension = extensionOf(fileName);
    return {
      id: `mock-${index + 1}`,
      title,
      fileName,
      extension,
      family: familyOf(fileName) ?? 'document',
      size: sizeKb * 1024,
      // Spread across the working day, so items from the same day still sort predictably.
      uploadedAt: new Date(now - daysAgo * day - index * 37 * 60 * 1000),
      category,
      hasFile: false
    };
  });
}
