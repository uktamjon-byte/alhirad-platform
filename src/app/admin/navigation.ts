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
    items: [{ label: 'nav.dashboard', icon: 'ti-smart-home', route: '/dashboard' }]
  },
  {
    label: 'nav.management',
    items: [
      {
        label: 'nav.users',
        icon: 'ti-users',
        children: [
          { label: 'nav.usersAgents', route: '/users/agents' },
          { label: 'nav.teachers', route: '/users/teachers' },
          { label: 'nav.students', route: '/users/students' }
        ]
      },
      { label: 'nav.groups', icon: 'ti-users-group', route: '/groups' },
      { label: 'nav.attendance', icon: 'ti-calendar-check', route: '/attendance' }
    ]
  },
  {
    label: 'nav.education',
    items: [
      { label: 'nav.themes', icon: 'ti-category', route: '/themes' },
      { label: 'nav.levels', icon: 'ti-stairs-up', route: '/levels' },
      { label: 'nav.tasks', icon: 'ti-checklist', route: '/tasks' },
      { label: 'nav.library', icon: 'ti-books', route: '/library' }
    ]
  },
  {
    label: 'nav.insights',
    items: [
      { label: 'nav.teacherRatings', icon: 'ti-star', route: '/teacher-ratings' },
      { label: 'nav.aiDashboard', icon: 'ti-sparkles', route: '/ai-dashboard' }
    ]
  }
];

const home: Crumb = { label: 'nav.dashboard', route: '/dashboard' };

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
