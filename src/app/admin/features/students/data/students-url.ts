import { ParamMap, Params } from '@angular/router';

import { readOption, readPage, readPageSize, unlessDefault } from '../../../../shared/list/list-params';
import { StudentsQuery, defaultSort, pageSizes, studentSorts } from './students.models';

// The list state lives in the URL, so reload, Back, and shared links restore it. Unknown or default
// values are dropped, so a clean URL means the default view. Group, level, and teacher ids are kept
// as given: they come from data, and an unknown one simply matches nothing.

export const defaultState: StudentsQuery = {
  search: '',
  group: null,
  level: null,
  teacher: null,
  sort: defaultSort,
  page: 1,
  pageSize: pageSizes[0]
};

export function readState(params: ParamMap): StudentsQuery {
  return {
    search: params.get('q') ?? '',
    group: params.get('group') || null,
    level: params.get('level') || null,
    teacher: params.get('teacher') || null,
    sort: readOption(params, 'sort', studentSorts) ?? defaultSort,
    page: readPage(params, 'page'),
    pageSize: readPageSize(params, 'size', pageSizes, defaultState.pageSize)
  };
}

export function writeState(state: StudentsQuery): Params {
  return {
    q: state.search.trim() || null,
    group: state.group,
    level: state.level,
    teacher: state.teacher,
    sort: unlessDefault(state.sort, defaultState.sort),
    page: unlessDefault(state.page, defaultState.page),
    size: unlessDefault(state.pageSize, defaultState.pageSize)
  };
}

export function hasFilters(state: StudentsQuery): boolean {
  return (
    state.search.trim() !== '' || state.group !== null || state.level !== null || state.teacher !== null
  );
}
