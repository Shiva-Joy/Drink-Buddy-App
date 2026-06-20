import { useContext } from 'react';
import AuthContext from '../context/AuthContext';

/**
 * useFeature — read per-user feature flags from the authenticated user.
 *
 * Backend stores `user.permissions = { sessions, rooms, bars, vendors,
 * healthReport, chatbot, achievements, chat }` — all booleans, default true.
 *
 * Usage:
 *   const canCreateSession = useFeature('sessions');
 *   {canCreateSession && <SessionFab />}
 *
 * Returns true if the flag is missing (legacy users) so existing accounts
 * keep full access until an admin explicitly disables a feature.
 */
export default function useFeature(key) {
  const ctx = useContext(AuthContext) || {};
  const user = ctx.user || {};
  const p = user.permissions || {};
  if (!key) return true;
  // Admins always have everything
  if (user.role === 'admin') return true;
  // Banned tier disables everything regardless of individual flags
  if (user.permissionTier === 'Banned' || user.isBlocked) return false;
  // Default true if undefined (existing users)
  return p[key] !== false;
}

/**
 * useFeatures — bulk version. Returns `{ sessions: true, rooms: false, ... }`.
 */
export function useFeatures() {
  const ctx = useContext(AuthContext) || {};
  const user = ctx.user || {};
  const p = user.permissions || {};
  const isAdmin = user.role === 'admin';
  const isBanned = user.permissionTier === 'Banned' || user.isBlocked;
  const keys = ['sessions', 'rooms', 'bars', 'vendors', 'healthReport', 'chatbot', 'achievements', 'chat'];
  return Object.fromEntries(keys.map(k => [k, isAdmin ? true : isBanned ? false : (p[k] !== false)]));
}
