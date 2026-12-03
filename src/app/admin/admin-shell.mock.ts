// MOCK DATA. Sample content for the admin shell, replaced as each feature supplies real data.
// These types are UI view models, not API contracts.

export interface ShellUser {
  name: string;
  firstName: string;
  email: string;
  role: string;
  initials: string;
}

export interface PageAction {
  label: string;
  icon: string;
  kind: 'primary' | 'secondary';
}

export const mockUser: ShellUser = {
  name: 'Aziza Karimova',
  firstName: 'Aziza',
  email: 'aziza.karimova@example.com',
  role: 'roles.administrator',
  initials: 'AK'
};

// Keyed by route path, in display order: secondary actions first, the primary action last.
export const mockPageActions: Readonly<Record<string, readonly PageAction[]>> = {
  'users/agents': [{ label: 'admin.actions.addUser', icon: 'ti-plus', kind: 'primary' }],
  'users/teachers': [{ label: 'admin.actions.addTeacher', icon: 'ti-plus', kind: 'primary' }],
  'users/students': [{ label: 'admin.actions.addStudent', icon: 'ti-plus', kind: 'primary' }],
  groups: [{ label: 'admin.actions.createGroup', icon: 'ti-plus', kind: 'primary' }],
  themes: [{ label: 'admin.actions.createTheme', icon: 'ti-plus', kind: 'primary' }],
  levels: [{ label: 'admin.actions.addLevel', icon: 'ti-plus', kind: 'primary' }],
  tasks: [
    { label: 'admin.actions.generateWithAi', icon: 'ti-sparkles', kind: 'secondary' },
    { label: 'admin.actions.createTask', icon: 'ti-plus', kind: 'primary' }
  ]
};
