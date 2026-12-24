export const ROLES = ['top', 'jungle', 'mid', 'bot', 'support'] as const;
export type Role = (typeof ROLES)[number];
