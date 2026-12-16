export interface Crumb {
  label: string;
  route?: string;
}

export interface NavChild {
  label: string;
  route: string;
}

export interface NavLink extends NavChild {
  icon: string;
  children?: undefined;
}

export interface NavGroup {
  label: string;
  icon: string;
  children: NavChild[];
  route?: undefined;
}

export type NavItem = NavLink | NavGroup;

export interface NavSection {
  label?: string;
  items: NavItem[];
}

export interface NavPage {
  label: string;
  route: string;
  breadcrumb: Crumb[];
}

// The single source for the sidebar and breadcrumbs, so permission filtering can later be added in
// one place. Labels are translation keys.
export const navigation: readonly NavSection[] = [
  {
    items: [{ label: 'admin.nav.dashboard', icon: 'ti-smart-home', route: '/dashboard' }]
  },
  {
    label: 'admin.nav.management',
    items: [
      {
        label: 'admin.nav.users',
        icon: 'ti-users',
        children: [
          { label: 'admin.nav.usersAgents', route: '/users/agents' },
          { label: 'admin.nav.teachers', route: '/users/teachers' },
          { label: 'admin.nav.students', route: '/users/students' }
        ]
      },
      { label: 'admin.nav.roles', icon: 'ti-shield-lock', route: '/roles' },
      { label: 'admin.nav.groups', icon: 'ti-users-group', route: '/groups' },
      { label: 'admin.nav.attendance', icon: 'ti-calendar-check', route: '/attendance' }
    ]
  },
  {
    label: 'admin.nav.education',
    items: [
      { label: 'admin.nav.themes', icon: 'ti-category', route: '/themes' },
      { label: 'admin.nav.levels', icon: 'ti-stairs-up', route: '/levels' },
      { label: 'admin.nav.tasks', icon: 'ti-checklist', route: '/tasks' },
      { label: 'admin.nav.library', icon: 'ti-books', route: '/library' }
    ]
  },
  {
    label: 'admin.nav.insights',
    items: [
      { label: 'admin.nav.teacherRatings', icon: 'ti-star', route: '/teacher-ratings' },
      { label: 'admin.nav.aiDashboard', icon: 'ti-sparkles', route: '/ai-dashboard' }
    ]
  }
];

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
