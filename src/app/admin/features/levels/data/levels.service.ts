import { Injectable } from '@angular/core';

import { createMockLevels, mockFailingSearch } from './levels.mock';
import {
  DuplicateCodeError,
  Level,
  LevelChanges,
  LevelPage,
  LevelSort,
  LevelsQuery,
  levelLimits
} from './levels.models';

// The Levels feature's only data access. Provided on the feature route.
//
// MOCK: an in-memory store with simulated latency. Its method shapes mirror a paged backend, so
// moving to HTTP changes only this file. It is NOT an API contract; see 06-levels.md.
@Injectable()
export class LevelsService {
  private levels: Level[] = createMockLevels();
  private nextId = this.levels.length + 1;

  async list(query: LevelsQuery): Promise<LevelPage> {
    await latency();
    const search = query.search.trim().toLocaleLowerCase();
    if (search === mockFailingSearch) {
      throw new Error('Mock list failure');
    }
    const matches = this.levels.filter(
      (level) =>
        !search ||
        level.code.toLocaleLowerCase().includes(search) ||
        level.name.toLocaleLowerCase().includes(search)
    );
    const sorted = matches.sort(comparators[query.sort]);
    const start = (query.page - 1) * query.pageSize;
    return { items: sorted.slice(start, start + query.pageSize), total: sorted.length };
  }

  async create(changes: LevelChanges): Promise<Level> {
    await latency();
    const level: Level = { id: `level-${this.nextId++}`, ...clean(changes), updatedAt: new Date() };
    this.assertUniqueCode(level.code, level.id);
    this.levels = [...this.levels, level];
    return level;
  }

  async update(id: string, changes: LevelChanges): Promise<Level> {
    await latency();
    const current = this.levels.find((level) => level.id === id);
    if (!current) {
      throw new Error('Level not found');
    }
    const updated: Level = { ...current, ...clean(changes), updatedAt: new Date() };
    this.assertUniqueCode(updated.code, id);
    this.levels = this.levels.map((level) => (level.id === id ? updated : level));
    return updated;
  }

  async remove(id: string): Promise<void> {
    await latency();
    this.levels = this.levels.filter((level) => level.id !== id);
  }

  /** The order a new level starts with: one past the highest, within the allowed range. */
  nextOrder(): number {
    const highest = Math.max(0, ...this.levels.map((level) => level.order));
    return Math.min(highest + 1, levelLimits.orderMax);
  }

  private assertUniqueCode(code: string, ownId: string): void {
    const key = code.toLocaleLowerCase();
    if (this.levels.some((level) => level.id !== ownId && level.code.toLocaleLowerCase() === key)) {
      throw new DuplicateCodeError();
    }
  }
}

function clean(changes: LevelChanges): LevelChanges {
  return {
    code: changes.code.trim(),
    name: changes.name.trim(),
    description: changes.description.trim(),
    order: changes.order
  };
}

function latency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}

const byText = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
// Ties keep a stable, readable order: by place in the progression, then by code.
const byOrder = (a: Level, b: Level) => a.order - b.order || byText(a.code, b.code);
const byName = (a: Level, b: Level) => byText(a.name, b.name) || byOrder(a, b);
const byUpdated = (a: Level, b: Level) => a.updatedAt.getTime() - b.updatedAt.getTime();

const comparators: Readonly<Record<LevelSort, (a: Level, b: Level) => number>> = {
  orderAsc: byOrder,
  orderDesc: (a, b) => byOrder(b, a),
  nameAsc: byName,
  nameDesc: (a, b) => byName(b, a),
  updatedAsc: byUpdated,
  updatedDesc: (a, b) => byUpdated(b, a)
};
