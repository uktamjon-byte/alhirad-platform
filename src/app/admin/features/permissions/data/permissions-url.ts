import { ParamMap, Params } from '@angular/router';

import { readOption, readPage, readPageSize, unlessDefault } from '../../../../shared/list/list-params';
import { TargetAction, permissionModules, targetActions } from '../../../access/permission-targets';

// The list state lives in the URL, so reload, Back, and shared links restore it. Unknown or default
// values are dropped, so a clean URL means the default view.

export const pageSizes = [10, 25, 50] as const;
export type PageSize = (typeof pageSizes)[number];

export interface PermissionsState {
  search: string;
  /** A module id, or null for all. */
  module: string | null;
  action: TargetAction | null;
  page: number;
  pageSize: PageSize;
}

export const defaultState: PermissionsState = {
  search: '',
  module: null,
  action: null,
  page: 1,
  pageSize: pageSizes[0]
};

const moduleIds = permissionModules.map(({ id }) => id);

export function readState(params: ParamMap): PermissionsState {
  return {
    search: params.get('q') ?? '',
    module: readOption(params, 'module', moduleIds),
    action: readOption(params, 'action', targetActions),
    page: readPage(params, 'page'),
    pageSize: readPageSize(params, 'size', pageSizes, defaultState.pageSize)
  };
}

export function writeState(state: PermissionsState): Params {
  return {
    q: state.search.trim() || null,
    module: state.module,
    action: state.action,
    page: unlessDefault(state.page, defaultState.page),
    size: unlessDefault(state.pageSize, defaultState.pageSize)
  };
}
