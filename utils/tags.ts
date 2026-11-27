import type { Tag } from '../config/apps';

/** Typed tag constants so a typo like '@smok' is a compile error, not a silently unselected test. */
export const smoke: Tag = '@smoke';
export const regression: Tag = '@regression';

/** Role tags let you run "everything for one role": npx playwright test --grep @role:problem_user */
export const roleTag = (role: string): string => `@role:${role}`;
