export type CurrentUser = {
  uid: string; username: string; fullName?: string; permissions: string[]; apps?: string[]; roles?: Record<string, string[]>;
}
export type Application = {
  uid: string; code: string; clientId: string; name: string; description?: string; baseUrl: string;
  displayOrder: number; isEnabled: boolean; isVisible: boolean; isUnderMaintenance: boolean;
  synchronizationStatus?: number | string;
}
export function safeLaunchUrl(value: string): string | null {
  try {
    const url = new URL(value)
    if (url.username || url.password) return null
    if (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) return url.href
  } catch { /* invalid URL */ }
  return null
}
// API is authoritative. Metadata comes from Keycloak via the API, not a local import table.
export function visibleApplications(value: unknown, user: CurrentUser): Application[] {
  if (!Array.isArray(value)) throw new Error('Tətbiq siyahısı gözlənilən formatda deyil.')
  const permissions = new Set(user.permissions)
  const seen = new Set<string>()
  return value.filter((a): a is Application => {
    if (!a || typeof a.uid !== 'string' || typeof a.code !== 'string' || typeof a.clientId !== 'string' || typeof a.name !== 'string' || typeof a.baseUrl !== 'string') return false
    if (seen.has(a.uid) || a.isEnabled !== true || a.isVisible !== true || a.isUnderMaintenance !== false || !permissions.has(`${a.code}.access`) || a.code !== a.clientId || !safeLaunchUrl(a.baseUrl)) return false
    seen.add(a.uid); return true
  }).sort((a,b) => (a.displayOrder || 0) - (b.displayOrder || 0) || a.name.localeCompare(b.name, 'az'))
}
export function readUser(data: unknown): CurrentUser {
  const u = data as CurrentUser
  if (!u || typeof u.uid !== 'string' || typeof u.username !== 'string' || !Array.isArray(u.permissions) || u.permissions.some(p=>typeof p !== 'string')) throw new Error('Profil məlumatı gözlənilən formatda deyil.')
  return u
}
