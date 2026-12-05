import { Injectable } from '@angular/core';

import { createMockThemes, mockFailingSearch } from './themes.mock';
import {
  Theme,
  ThemeChanges,
  ThemeNotFoundError,
  ThemePage,
  ThemeSort,
  ThemesQuery
} from './themes.models';

// The Themes feature's only data access. Provided on the feature route, so the list, form, and
// view pages share it.
//
// MOCK: an in-memory store with simulated latency. Its method shapes mirror a paged backend, so
// moving to HTTP changes only this file. It is NOT an API contract; see 07-themes.md.
@Injectable()
export class ThemesService {
  private themes: Theme[] = createMockThemes();
  private nextId = this.themes.length + 1;

  async list(query: ThemesQuery): Promise<ThemePage> {
    await latency();
    const search = query.search.trim().toLocaleLowerCase();
    if (search === mockFailingSearch) {
      throw new Error('Mock list failure');
    }
    const matches = this.themes.filter(
      (theme) =>
        (!search || theme.title.toLocaleLowerCase().includes(search)) &&
        (!query.category || theme.category === query.category) &&
        (!query.status || theme.status === query.status)
    );
    const sorted = matches.sort(comparators[query.sort]);
    const start = (query.page - 1) * query.pageSize;
    return { items: sorted.slice(start, start + query.pageSize), total: sorted.length };
  }

  async get(id: string): Promise<Theme> {
    await latency();
    return this.find(id);
  }

  /** New themes wait for review, whether written by hand or generated. */
  async create(changes: ThemeChanges): Promise<Theme> {
    await latency();
    const theme: Theme = {
      id: `theme-${this.nextId++}`,
      ...clean(changes),
      status: 'pending',
      updatedAt: new Date()
    };
    this.themes = [...this.themes, theme];
    return theme;
  }

  /**
   * INTERIM (07-themes.md): saving sends the theme back for review, so changed text is never shown
   * as approved. What editing a reviewed theme does is still open.
   */
  async update(id: string, changes: ThemeChanges): Promise<Theme> {
    await latency();
    const updated: Theme = {
      ...this.find(id),
      ...clean(changes),
      status: 'pending',
      updatedAt: new Date()
    };
    this.themes = this.themes.map((theme) => (theme.id === id ? updated : theme));
    return updated;
  }

  async remove(id: string): Promise<void> {
    await latency();
    this.themes = this.themes.filter((theme) => theme.id !== id);
  }

  private find(id: string): Theme {
    const theme = this.themes.find((candidate) => candidate.id === id);
    if (!theme) {
      throw new ThemeNotFoundError();
    }
    return theme;
  }
}

function clean(changes: ThemeChanges): ThemeChanges {
  return {
    title: changes.title.trim(),
    category: changes.category,
    description: changes.description.trim(),
    explanation: changes.explanation.trim()
  };
}

function latency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}

const byTitle = (a: Theme, b: Theme) =>
  a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true });
const byUpdated = (a: Theme, b: Theme) =>
  a.updatedAt.getTime() - b.updatedAt.getTime() || byTitle(a, b);

const comparators: Readonly<Record<ThemeSort, (a: Theme, b: Theme) => number>> = {
  titleAsc: byTitle,
  titleDesc: (a, b) => byTitle(b, a),
  updatedAsc: byUpdated,
  updatedDesc: (a, b) => byUpdated(b, a)
};
