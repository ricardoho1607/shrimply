export const MAX_PROFILE_NICKNAME_LENGTH = 40;

export function getProfileDisplayName(user: { nickname?: string; name?: string; email?: string } | null | undefined) {
  return user?.nickname?.trim() || user?.name?.trim() || user?.email?.split('@')[0] || '';
}
