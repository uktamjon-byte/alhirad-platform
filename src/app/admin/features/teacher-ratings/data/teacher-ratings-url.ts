import { ParamMap, Params } from '@angular/router';

import { readOption, readPage, readPageSize, unlessDefault } from '../../../../shared/list/list-params';
import {
  RatingsQuery,
  Score,
  TeachersQuery,
  defaultRatingSort,
  defaultTeacherSort,
  pageSizes,
  ratingSorts,
  scores,
  teacherSorts
} from './teacher-ratings.models';

// Both pages keep their state in the URL, so reload, Back, and shared links restore it. Unknown or
// default values are dropped, so a clean URL means the default view.

// The teacher list.

export const defaultTeachersState: TeachersQuery = {
  search: '',
  sort: defaultTeacherSort,
  page: 1,
  pageSize: pageSizes[0]
};

export function readTeachersState(params: ParamMap): TeachersQuery {
  return {
    search: params.get('q') ?? '',
    sort: readOption(params, 'sort', teacherSorts) ?? defaultTeacherSort,
    page: readPage(params, 'page'),
    pageSize: readPageSize(params, 'size', pageSizes, defaultTeachersState.pageSize)
  };
}

export function writeTeachersState(state: TeachersQuery): Params {
  return {
    q: state.search.trim() || null,
    sort: unlessDefault(state.sort, defaultTeachersState.sort),
    page: unlessDefault(state.page, defaultTeachersState.page),
    size: unlessDefault(state.pageSize, defaultTeachersState.pageSize)
  };
}

// One teacher's ratings.

export const defaultRatingsState: RatingsQuery = {
  score: null,
  comments: 'all',
  sort: defaultRatingSort,
  page: 1,
  pageSize: pageSizes[0]
};

function readScore(params: ParamMap): Score | null {
  const value = Number(params.get('score'));
  return scores.find((score) => score === value) ?? null;
}

export function readRatingsState(params: ParamMap): RatingsQuery {
  return {
    score: readScore(params),
    comments: readOption(params, 'comments', ['withComments'] as const) ?? 'all',
    sort: readOption(params, 'sort', ratingSorts) ?? defaultRatingSort,
    page: readPage(params, 'page'),
    pageSize: readPageSize(params, 'size', pageSizes, defaultRatingsState.pageSize)
  };
}

export function writeRatingsState(state: RatingsQuery): Params {
  return {
    score: state.score,
    comments: unlessDefault(state.comments, defaultRatingsState.comments),
    sort: unlessDefault(state.sort, defaultRatingsState.sort),
    page: unlessDefault(state.page, defaultRatingsState.page),
    size: unlessDefault(state.pageSize, defaultRatingsState.pageSize)
  };
}

export function hasRatingFilters(state: RatingsQuery): boolean {
  return state.score !== null || state.comments !== 'all';
}
