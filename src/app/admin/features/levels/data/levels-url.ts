import { ParamMap, Params } from '@angular/router';

import { readOption, readPage, readPageSize, unlessDefault } from '../../../../shared/list/list-params';
import { LevelsQuery, defaultSort, levelSorts, pageSizes } from './levels.models';

// The page state lives in the URL, so reload, Back, and shared links restore it. Unknown or
// default values are dropped, so a clean URL means the default view.

export const defaultState: LevelsQuery = {
  search: '',
  sort: defaultSort,
  page: 1,
  pageSize: pageSizes[0]
};

export function readState(params: ParamMap): LevelsQuery {
  return {
    search: params.get('q') ?? '',
    sort: readOption(params, 'sort', levelSorts) ?? defaultSort,
    page: readPage(params, 'page'),
    pageSize: readPageSize(params, 'size', pageSizes, defaultState.pageSize)
  };
}

export function writeState(state: LevelsQuery): Params {
  return {
    q: state.search.trim() || null,
    sort: unlessDefault(state.sort, defaultState.sort),
    page: unlessDefault(state.page, defaultState.page),
    size: unlessDefault(state.pageSize, defaultState.pageSize)
  };
}

export function hasSearch(state: LevelsQuery): boolean {
  return state.search.trim() !== '';
}
