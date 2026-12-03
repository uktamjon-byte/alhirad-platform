import { CategoryId, FormatFamily, SortOption } from './library.models';

export interface FormatInfo {
  family: FormatFamily;
  label: string;
  extensions: readonly string[];
  icon: string;
  /** Soft color for the format tile. The extension is always shown as text beside it. */
  tone: string;
}

// The accepted formats. Interim list: see 05-library.md → Dependencies.
export const formats: readonly FormatInfo[] = [
  { family: 'pdf', label: 'library.formats.pdf', extensions: ['pdf'], icon: 'ti-file-type-pdf', tone: 'bg-label-danger' },
  {
    family: 'document',
    label: 'library.formats.document',
    extensions: ['doc', 'docx', 'odt', 'rtf', 'txt'],
    icon: 'ti-file-type-doc',
    tone: 'bg-label-primary'
  },
  {
    family: 'presentation',
    label: 'library.formats.presentation',
    extensions: ['ppt', 'pptx', 'odp'],
    icon: 'ti-file-type-ppt',
    tone: 'bg-label-warning'
  },
  {
    family: 'spreadsheet',
    label: 'library.formats.spreadsheet',
    extensions: ['xls', 'xlsx', 'ods'],
    icon: 'ti-file-type-xls',
    tone: 'bg-label-success'
  },
  { family: 'ebook', label: 'library.formats.ebook', extensions: ['epub'], icon: 'ti-book', tone: 'bg-label-info' }
];

export function formatInfo(family: FormatFamily): FormatInfo {
  return formats.find((format) => format.family === family) ?? formats[0];
}

/** The lower-case extension of a file name, or '' when it has none. */
export function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot > 0 ? fileName.slice(dot + 1).toLowerCase() : '';
}

/** The accepted format family of a file name, or null when the format isn't accepted. */
export function familyOf(fileName: string): FormatFamily | null {
  const extension = extensionOf(fileName);
  return formats.find((format) => format.extensions.includes(extension))?.family ?? null;
}

/** For the file input's `accept`, such as ".pdf,.doc,…". */
export const acceptedExtensions = formats.flatMap((format) => format.extensions.map((ext) => `.${ext}`));

// Interim upload limits: see 05-library.md → Dependencies.
export const maxFileSize = 100 * 1024 * 1024;
export const maxBatchSize = 20;

export interface CategoryInfo {
  id: CategoryId;
  label: string;
}

// Interim fixed list until categories are decided: see 05-library.md → Dependencies.
export const categories: readonly CategoryInfo[] = [
  { id: 'textbooks', label: 'library.categories.textbooks' },
  { id: 'workbooks', label: 'library.categories.workbooks' },
  { id: 'readers', label: 'library.categories.readers' },
  { id: 'presentations', label: 'library.categories.presentations' },
  { id: 'reference', label: 'library.categories.reference' },
  { id: 'other', label: 'library.categories.other' }
];

export function categoryLabel(id: CategoryId): string {
  return categories.find((category) => category.id === id)?.label ?? 'library.categories.other';
}

export interface SortInfo {
  id: SortOption;
  label: string;
}

export const sortOptions: readonly SortInfo[] = [
  { id: 'newest', label: 'library.sort.newest' },
  { id: 'oldest', label: 'library.sort.oldest' },
  { id: 'titleAsc', label: 'library.sort.titleAsc' },
  { id: 'titleDesc', label: 'library.sort.titleDesc' },
  { id: 'largest', label: 'library.sort.largest' },
  { id: 'smallest', label: 'library.sort.smallest' }
];

export const defaultSort: SortOption = 'newest';
