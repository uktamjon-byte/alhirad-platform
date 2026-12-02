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
  'users/agents': [{ label: 'actions.addUser', icon: 'ti-plus', kind: 'primary' }],
  'users/teachers': [{ label: 'actions.addTeacher', icon: 'ti-plus', kind: 'primary' }],
  'users/students': [{ label: 'actions.addStudent', icon: 'ti-plus', kind: 'primary' }],
  groups: [{ label: 'actions.createGroup', icon: 'ti-plus', kind: 'primary' }],
  themes: [{ label: 'actions.createTheme', icon: 'ti-plus', kind: 'primary' }],
  levels: [{ label: 'actions.addLevel', icon: 'ti-plus', kind: 'primary' }],
  tasks: [
    { label: 'actions.generateWithAi', icon: 'ti-sparkles', kind: 'secondary' },
    { label: 'actions.createTask', icon: 'ti-plus', kind: 'primary' }
  ],
  library: [{ label: 'actions.uploadFile', icon: 'ti-upload', kind: 'primary' }]
};
