import { LanguageCode } from '../core/i18n/languages';
import { MenuEntry } from './access/permissions.models';

export interface Crumb {
  label: string;
  route?: string;
}

export interface NavChild {
  label: string;
  route: string;
  /** An added link's own label, already in the interface language, shown instead of `label`. */
  text?: string;
}

export interface NavLink extends NavChild {
  id?: undefined;
  icon: string;
  children?: undefined;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: string;
  children: NavChild[];
  route?: undefined;
}

export type NavItem = NavLink | NavGroup;

export interface NavSection {
  id: string;
  label?: string;
  items: NavItem[];
}

export interface NavPage {
  label: string;
  route: string;
  breadcrumb: Crumb[];
}

// The single source for the built-in sidebar links and breadcrumbs. Labels are translation keys.
// Links added with a permission join them in `menuWith()`, under the section and group ids here.
export const navigation: readonly NavSection[] = [
  {
    id: 'top',
    items: [{ label: 'admin.nav.dashboard', icon: 'ti-smart-home', route: '/dashboard' }]
  },
  {
    id: 'management',
    label: 'admin.nav.management',
    items: [
      {
        id: 'users',
        label: 'admin.nav.users',
        icon: 'ti-users',
        children: [
          { label: 'admin.nav.usersAgents', route: '/users/agents' },
          { label: 'admin.nav.teachers', route: '/users/teachers' },
          { label: 'admin.nav.students', route: '/users/students' }
        ]
      },
      {
        id: 'rolesPermissions',
        label: 'admin.nav.rolesPermissions',
        icon: 'ti-shield-lock',
        children: [
          { label: 'admin.nav.roles', route: '/roles' },
          { label: 'admin.nav.permissions', route: '/permissions' }
        ]
      },
      { label: 'admin.nav.groups', icon: 'ti-users-group', route: '/groups' },
      { label: 'admin.nav.attendance', icon: 'ti-calendar-check', route: '/attendance' }
    ]
  },
  {
    id: 'education',
    label: 'admin.nav.education',
    items: [
      { label: 'admin.nav.themes', icon: 'ti-category', route: '/themes' },
      { label: 'admin.nav.levels', icon: 'ti-stairs-up', route: '/levels' },
      { label: 'admin.nav.tasks', icon: 'ti-checklist', route: '/tasks' },
      { label: 'admin.nav.library', icon: 'ti-books', route: '/library' }
    ]
  },
  {
    id: 'insights',
    label: 'admin.nav.insights',
    items: [
      { label: 'admin.nav.teacherRatings', icon: 'ti-star', route: '/teacher-ratings' },
      { label: 'admin.nav.aiDashboard', icon: 'ti-sparkles', route: '/ai-dashboard' }
    ]
  }
];

/**
 * The sidebar's menu: the built-in links, then the links added with permissions, each at the end of
 * its section or group. Links the user can't open are left out, with any group or section they
 * leave empty. Read it through `Access.menu`.
 */
export function menuWith(
  entries: readonly MenuEntry[],
  language: LanguageCode,
  canOpen: (route: string) => boolean
): readonly NavSection[] {
  const linksIn = (parent: string): NavLink[] =>
    entries
      .filter((entry) => entry.parent === parent)
      .map(({ route, labels, icon }) => {
        const text = labels[language] || labels.en;
        return { label: text, text, route, icon: icon ?? 'ti-list' };
      });
  return navigation
    .map((section) => ({
      ...section,
      items: [...section.items, ...linksIn(section.id)].flatMap((item): NavItem[] => {
        if (!item.children) {
          return canOpen(item.route) ? [item] : [];
        }
        const children = [...item.children, ...linksIn(item.id)].filter(({ route }) => canOpen(route));
        return children.length > 0 ? [{ ...item, children }] : [];
      })
    }))
    .filter(({ items }) => items.length > 0);
}

const home: Crumb = { label: 'admin.nav.dashboard', route: '/dashboard' };

export function breadcrumbFor(label: string, group?: string): Crumb[] {
  if (label === home.label) {
    return [];
  }
  return group ? [home, { label: group }, { label }] : [home, { label }];
}

export const navPages: readonly NavPage[] = navigation
  .flatMap((section) => section.items)
  .flatMap((item): NavPage[] =>
    item.children
      ? item.children.map((child) => ({
          ...child,
          breadcrumb: breadcrumbFor(child.label, item.label)
        }))
      : [{ ...item, breadcrumb: breadcrumbFor(item.label) }]
  );
