import { ParamMap, Params } from '@angular/router';

import { readOption, readPage, readPageSize, unlessDefault } from '../../../../shared/list/list-params';
import {
  ThemesQuery,
  defaultSort,
  pageSizes,
  themeCategories,
  themeSorts,
  themeStatuses
} from './themes.models';

// The list state lives in the URL, so reload, Back, and shared links restore it. Unknown or default
// values are dropped, so a clean URL means the default view.

export const defaultState: ThemesQuery = {
  search: '',
  category: null,
  status: null,
  sort: defaultSort,
  page: 1,
  pageSize: pageSizes[0]
};

export function readState(params: ParamMap): ThemesQuery {
  return {
    search: params.get('q') ?? '',
    category: readOption(params, 'category', themeCategories),
    status: readOption(params, 'status', themeStatuses),
    sort: readOption(params, 'sort', themeSorts) ?? defaultSort,
    page: readPage(params, 'page'),
    pageSize: readPageSize(params, 'size', pageSizes, defaultState.pageSize)
  };
}

export function writeState(state: ThemesQuery): Params {
  return {
    q: state.search.trim() || null,
    category: state.category,
    status: state.status,
    sort: unlessDefault(state.sort, defaultState.sort),
    page: unlessDefault(state.page, defaultState.page),
    size: unlessDefault(state.pageSize, defaultState.pageSize)
  };
}

export function hasFilters(state: ThemesQuery): boolean {
  return state.search.trim() !== '' || state.category !== null || state.status !== null;
}
