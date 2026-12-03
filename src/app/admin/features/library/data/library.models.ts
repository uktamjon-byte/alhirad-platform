// View models for the Library UI. They are NOT an API contract: the backend contract is undecided
// (see context/features/05-library.md → Dependencies). Only LibraryService maps data into them.

export type FormatFamily = 'pdf' | 'document' | 'presentation' | 'spreadsheet' | 'ebook';

export type CategoryId = 'textbooks' | 'workbooks' | 'readers' | 'presentations' | 'reference' | 'other';

export interface Material {
  id: string;
  title: string;
  /** The original file name, with its extension. */
  fileName: string;
  extension: string;
  family: FormatFamily;
  /** In bytes. */
  size: number;
  uploadedAt: Date;
  category: CategoryId;
  /** Whether a file can be opened or downloaded. Sample items have none. */
  hasFile: boolean;
}

export interface MaterialChanges {
  title: string;
  category: CategoryId;
}

export type SortOption = 'newest' | 'oldest' | 'titleAsc' | 'titleDesc' | 'largest' | 'smallest';

export type LibraryView = 'grid' | 'list';

export const pageSizes = [12, 24, 48] as const;
export type PageSize = (typeof pageSizes)[number];

export interface LibraryQuery {
  search: string;
  category: CategoryId | null;
  family: FormatFamily | null;
  sort: SortOption;
  page: number;
  pageSize: PageSize;
}

export interface MaterialPage {
  items: readonly Material[];
  total: number;
}
