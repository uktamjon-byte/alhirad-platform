import { ParamMap, Params } from '@angular/router';

import { readOption, readPage, readPageSize, unlessDefault } from '../../../../shared/list/list-params';
import { categories, defaultSort, formats, sortOptions } from './library-options';
import { LibraryQuery, LibraryView, pageSizes } from './library.models';

// The page state lives in the URL, so reload, Back, and shared links restore it. Unknown or
// default values are dropped, so a clean URL means the default view.

export interface LibraryState extends LibraryQuery {
  view: LibraryView;
}

export const defaultState: LibraryState = {
  search: '',
  category: null,
  family: null,
  sort: defaultSort,
  page: 1,
  pageSize: pageSizes[0],
  view: 'grid'
};

export function readState(params: ParamMap): LibraryState {
  return {
    search: params.get('q') ?? '',
    category: readOption(params, 'category', categories.map((category) => category.id)),
    family: readOption(params, 'format', formats.map((format) => format.family)),
    sort: readOption(params, 'sort', sortOptions.map((option) => option.id)) ?? defaultSort,
    page: readPage(params, 'page'),
    pageSize: readPageSize(params, 'size', pageSizes, defaultState.pageSize),
    view: readOption(params, 'view', ['grid', 'list'] as const) ?? defaultState.view
  };
}

export function writeState(state: LibraryState): Params {
  return {
    q: state.search.trim() || null,
    category: state.category,
    format: state.family,
    sort: unlessDefault(state.sort, defaultState.sort),
    page: unlessDefault(state.page, defaultState.page),
    size: unlessDefault(state.pageSize, defaultState.pageSize),
    view: unlessDefault(state.view, defaultState.view)
  };
}

export function hasFilters(state: LibraryQuery): boolean {
  return state.search.trim() !== '' || state.category !== null || state.family !== null;
}
