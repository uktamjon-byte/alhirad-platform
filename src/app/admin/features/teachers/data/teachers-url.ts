import { ParamMap, Params } from '@angular/router';

import { readOption, readPage, readPageSize, unlessDefault } from '../../../../shared/list/list-params';
import { TeachersQuery, defaultSort, groupsFilters, pageSizes, teacherSorts } from './teachers.models';

// The list state lives in the URL, so reload, Back, and shared links restore it. Unknown or default
// values are dropped, so a clean URL means the default view. Level ids are kept as given: they come
// from data, and an unknown one simply matches nothing.

export const defaultState: TeachersQuery = {
  search: '',
  level: null,
  groups: 'all',
  sort: defaultSort,
  page: 1,
  pageSize: pageSizes[0]
};

export function readState(params: ParamMap): TeachersQuery {
  return {
    search: params.get('q') ?? '',
    level: params.get('level') || null,
    groups: readOption(params, 'groups', groupsFilters) ?? defaultState.groups,
    sort: readOption(params, 'sort', teacherSorts) ?? defaultSort,
    page: readPage(params, 'page'),
    pageSize: readPageSize(params, 'size', pageSizes, defaultState.pageSize)
  };
}

export function writeState(state: TeachersQuery): Params {
  return {
    q: state.search.trim() || null,
    level: state.level,
    groups: unlessDefault(state.groups, defaultState.groups),
    sort: unlessDefault(state.sort, defaultState.sort),
    page: unlessDefault(state.page, defaultState.page),
    size: unlessDefault(state.pageSize, defaultState.pageSize)
  };
}

export function hasFilters(state: TeachersQuery): boolean {
  return state.search.trim() !== '' || state.level !== null || state.groups !== defaultState.groups;
}
