import { ParamMap } from '@angular/router';

// Helpers for list pages that keep their search, filters, sort, and page in the URL. Each feature
// defines its own state shape and parameter names; these only read and clean single values.
// The Library (features/library/data/library-url.ts) is the reference.

/** One of `allowed`, or null when the parameter is missing or unknown. */
export function readOption<T extends string>(
  params: ParamMap,
  key: string,
  allowed: readonly T[]
): T | null {
  const value = params.get(key);
  return allowed.find((candidate) => candidate === value) ?? null;
}

/** A page number from 1 up; anything else is page 1. */
export function readPage(params: ParamMap, key: string): number {
  const page = Number(params.get(key));
  return Number.isInteger(page) && page > 1 ? page : 1;
}

/** One of the offered page sizes, or `fallback`. */
export function readPageSize<T extends number>(
  params: ParamMap,
  key: string,
  allowed: readonly T[],
  fallback: T
): T {
  const size = Number(params.get(key));
  return allowed.find((candidate) => candidate === size) ?? fallback;
}

/** The value, or null when it's the default, so a clean URL means the default view. */
export function unlessDefault<T>(value: T, fallback: T): T | null {
  return value === fallback ? null : value;
}
