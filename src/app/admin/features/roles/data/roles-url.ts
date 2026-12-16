import { ParamMap, Params } from '@angular/router';

import { readOption, unlessDefault } from '../../../../shared/list/list-params';
import { RolesState, roleTypeFilters } from './roles.models';

// The list state lives in the URL, so reload, Back, and shared links restore it. Unknown or default
// values are dropped, so a clean URL means the default view.

export const defaultState: RolesState = { search: '', type: 'all' };

export function readState(params: ParamMap): RolesState {
  return {
    search: params.get('q') ?? '',
    type: readOption(params, 'type', roleTypeFilters) ?? defaultState.type
  };
}

export function writeState(state: RolesState): Params {
  return {
    q: state.search.trim() || null,
    type: unlessDefault(state.type, defaultState.type)
  };
}
