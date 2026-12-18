// The catalogue: every page and action a permission can control (15-permissions.md → Targets). A
// button that isn't listed here can't be controlled, so add its action when building a feature.
//
// The ids are the frontend's own, not a backend contract. They use a colon (`library:delete`), so
// the i18n checker doesn't take them for translation keys.

/** `view` is access to the page and its sidebar link. The rest are actions on that page. */
export const targetActions = [
  'view',
  'create',
  'edit',
  'delete',
  'upload',
  'download',
  'changeDefaults',
  'assign'
] as const;

export type TargetAction = (typeof targetActions)[number];

/** An admin page, which groups the permissions about it. */
export interface PermissionModule {
  id: string;
  /** The page's name, as a translation key. */
  label: string;
  route: string;
  actions: readonly TargetAction[];
}

export interface PermissionTarget {
  /** `<module>:<action>`, and the key of the permission that controls it. */
  id: string;
  module: PermissionModule;
  action: TargetAction;
}

const crud: readonly TargetAction[] = ['view', 'create', 'edit', 'delete'];

/** In sidebar order. */
export const permissionModules: readonly PermissionModule[] = [
  { id: 'dashboard', label: 'admin.nav.dashboard', route: '/dashboard', actions: ['view'] },
  { id: 'usersAgents', label: 'admin.nav.usersAgents', route: '/users/agents', actions: ['view'] },
  { id: 'teachers', label: 'admin.nav.teachers', route: '/users/teachers', actions: crud },
  { id: 'students', label: 'admin.nav.students', route: '/users/students', actions: crud },
  { id: 'roles', label: 'admin.nav.roles', route: '/roles', actions: crud },
  {
    id: 'permissions',
    label: 'admin.nav.permissions',
    route: '/permissions',
    actions: [...crud, 'assign']
  },
  { id: 'groups', label: 'admin.nav.groups', route: '/groups', actions: crud },
  { id: 'attendance', label: 'admin.nav.attendance', route: '/attendance', actions: ['view'] },
  { id: 'themes', label: 'admin.nav.themes', route: '/themes', actions: crud },
  { id: 'levels', label: 'admin.nav.levels', route: '/levels', actions: crud },
  { id: 'tasks', label: 'admin.nav.tasks', route: '/tasks', actions: ['view'] },
  {
    id: 'library',
    label: 'admin.nav.library',
    route: '/library',
    actions: ['view', 'upload', 'edit', 'download', 'delete']
  },
  {
    id: 'teacherRatings',
    label: 'admin.nav.teacherRatings',
    route: '/teacher-ratings',
    actions: ['view']
  },
  {
    id: 'aiDashboard',
    label: 'admin.nav.aiDashboard',
    route: '/ai-dashboard',
    actions: ['view', 'changeDefaults']
  },
  // Not in the sidebar, so its permission may add a link.
  { id: 'profile', label: 'admin.nav.profile', route: '/profile', actions: ['view'] }
];

/** Module by module, with page access first. */
export const permissionTargets: readonly PermissionTarget[] = permissionModules.flatMap((module) =>
  module.actions.map((action) => ({ id: `${module.id}:${action}`, module, action }))
);

const targetsById = new Map(permissionTargets.map((target) => [target.id, target]));

export function findTarget(id: string): PermissionTarget | undefined {
  return targetsById.get(id);
}

export const actionLabels: Readonly<Record<TargetAction, string>> = {
  view: 'permissions.actionNames.view',
  create: 'permissions.actionNames.create',
  edit: 'permissions.actionNames.edit',
  delete: 'permissions.actionNames.delete',
  upload: 'permissions.actionNames.upload',
  download: 'permissions.actionNames.download',
  changeDefaults: 'permissions.actionNames.changeDefaults',
  assign: 'permissions.actionNames.assign'
};

export type Translate = (key: string, params?: Record<string, unknown>) => string;

/** "Library: Delete", in the interface language. */
export function targetName(target: PermissionTarget, translate: Translate): string {
  return translate('permissions.targetName', {
    module: translate(target.module.label),
    action: translate(actionLabels[target.action])
  });
}
