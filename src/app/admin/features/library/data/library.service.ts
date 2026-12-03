import { Injectable, signal } from '@angular/core';

import { extensionOf, familyOf } from './library-options';
import { CategoryId, LibraryQuery, Material, MaterialChanges, MaterialPage } from './library.models';
import { createMockMaterials, mockFailingFileName, mockFailingSearch } from './library.mock';

export interface UploadDetails {
  title: string;
  category: CategoryId;
}

// The Library's only data access. Provided on the feature route.
//
// MOCK: an in-memory store with simulated latency. Its method shapes mirror a paged backend, so
// moving to HTTP changes only this file. It is NOT an API contract; see 05-library.md.
@Injectable()
export class LibraryService {
  private materials: Material[] = createMockMaterials();
  // Uploaded files, kept for Open and Download until the page reloads.
  private readonly files = new Map<string, File>();
  private nextUploadId = 1;
  private readonly changes = signal(0);

  /** Increases after every change, so lists know to load again. */
  readonly version = this.changes.asReadonly();

  /**
   * Uploads one file, reporting progress from 0 to 1. MOCK: simulated at about 25 MB/s, between
   * 0.6 and 3 seconds per file, and a file whose name contains "fail" fails part-way.
   */
  async upload(
    file: File,
    details: UploadDetails,
    onProgress: (fraction: number) => void
  ): Promise<Material> {
    const duration = Math.min(3000, Math.max(600, (file.size / (25 * 1024 * 1024)) * 1000));
    const fails = file.name.toLocaleLowerCase().includes(mockFailingFileName);
    const start = Date.now();

    await new Promise<void>((resolve, reject) => {
      const timer = setInterval(() => {
        const fraction = Math.min(1, (Date.now() - start) / duration);
        if (fails && fraction >= 0.6) {
          clearInterval(timer);
          reject(new Error('Mock upload failure'));
          return;
        }
        onProgress(fraction);
        if (fraction === 1) {
          clearInterval(timer);
          resolve();
        }
      }, 100);
    });

    const extension = extensionOf(file.name);
    const material: Material = {
      id: `upload-${this.nextUploadId++}`,
      title: details.title.trim(),
      fileName: file.name,
      extension,
      family: familyOf(file.name) ?? 'document',
      size: file.size,
      uploadedAt: new Date(),
      category: details.category,
      hasFile: true
    };
    this.materials = [...this.materials, material];
    this.files.set(material.id, file);
    this.changed();
    return material;
  }

  async list(query: LibraryQuery): Promise<MaterialPage> {
    await this.latency();
    const search = query.search.trim().toLocaleLowerCase();
    if (search === mockFailingSearch) {
      throw new Error('Mock list failure');
    }

    const matches = this.materials.filter(
      (material) =>
        (!search ||
          material.title.toLocaleLowerCase().includes(search) ||
          material.fileName.toLocaleLowerCase().includes(search)) &&
        (!query.category || material.category === query.category) &&
        (!query.family || material.family === query.family)
    );
    const sorted = matches.sort(comparators[query.sort]);
    const start = (query.page - 1) * query.pageSize;
    return { items: sorted.slice(start, start + query.pageSize), total: sorted.length };
  }

  async update(id: string, changes: MaterialChanges): Promise<Material> {
    await this.latency();
    const current = this.materials.find((material) => material.id === id);
    if (!current) {
      throw new Error('Material not found');
    }
    const updated: Material = { ...current, title: changes.title.trim(), category: changes.category };
    this.materials = this.materials.map((material) => (material.id === id ? updated : material));
    this.changed();
    return updated;
  }

  async setCategory(ids: readonly string[], category: CategoryId): Promise<void> {
    await this.latency();
    const targets = new Set(ids);
    this.materials = this.materials.map((material) =>
      targets.has(material.id) ? { ...material, category } : material
    );
    this.changed();
  }

  async remove(ids: readonly string[]): Promise<void> {
    await this.latency();
    const targets = new Set(ids);
    this.materials = this.materials.filter((material) => !targets.has(material.id));
    ids.forEach((id) => this.files.delete(id));
    this.changed();
  }

  /** The uploaded file, for Open and Download. MOCK: only files uploaded since the page loaded. */
  fileFor(id: string): File | undefined {
    return this.files.get(id);
  }

  private changed(): void {
    this.changes.update((version) => version + 1);
  }

  private latency(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
  }
}

const byTitle = (a: Material, b: Material) =>
  a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true });
const byDate = (a: Material, b: Material) => a.uploadedAt.getTime() - b.uploadedAt.getTime();
const bySize = (a: Material, b: Material) => a.size - b.size;

const comparators: Readonly<Record<LibraryQuery['sort'], (a: Material, b: Material) => number>> = {
  newest: (a, b) => byDate(b, a),
  oldest: byDate,
  titleAsc: byTitle,
  titleDesc: (a, b) => byTitle(b, a),
  largest: (a, b) => bySize(b, a),
  smallest: bySize
};
