export type Role = 'LEARNER' | 'SUPPORT' | 'EDITOR' | 'ADMIN';
export type Permission = 'staff' | 'content' | 'messages' | 'users.view' | 'users.manage';

/** What each role may do in the admin area. ADMIN can do everything. Learners have no admin access. */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  LEARNER: [],
  SUPPORT: ['staff', 'messages', 'users.view'],
  EDITOR: ['staff', 'content'],
  ADMIN: ['staff', 'content', 'messages', 'users.view', 'users.manage'],
};
export const STAFF_ROLES: Role[] = ['SUPPORT', 'EDITOR', 'ADMIN'];
