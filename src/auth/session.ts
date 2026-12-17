import Keycloak from 'keycloak-js'
import { readUser, visibleApplications } from './catalog'
const origin = window.location.origin + '/'
const config = import.meta.env
const apiBase = (config.VITE_IDENTITY_API_URL || 'https://localhost:7130').replace(/\/+$/, '')
export const kc = new Keycloak({ url: config.VITE_KEYCLOAK_URL || 'http://10.11.1.88:8080', realm: config.VITE_KEYCLOAK_REALM || 'dedkr-prod', clientId: config.VITE_KEYCLOAK_CLIENT || 'dedkr-portal' })
let initPromise: Promise<boolean> | undefined
let refreshing: Promise<boolean> | undefined
export function initSession() {
  // init once, even if a React component remounts; process OIDC callback, restore SSO or open the branded Keycloak login.
  return initPromise ??= kc.init({ onLoad: 'login-required', pkceMethod: 'S256', checkLoginIframe: false, redirectUri: origin, responseMode: 'fragment' })
}
export function login() { return kc.login({ redirectUri: origin }) }
export function logout() { return kc.logout({ redirectUri: origin }) }
export function refresh(minValidity = 30): Promise<boolean> {
  if (!kc.authenticated || !kc.token) return Promise.reject(new Error('Sessiya bitib. Yenidən daxil olun.'))
  if (refreshing) return refreshing
  refreshing = kc.updateToken(minValidity).finally(() => { refreshing = undefined })
  return refreshing
}
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); this.name = 'ApiError' } }
export async function api<T = unknown>(path: string, method = 'GET', signal?: AbortSignal, body?: unknown): Promise<T> {
  if (!kc.authenticated || !kc.token) throw new ApiError(401, 'Sessiya bitib. Yenidən daxil olun.')
  const res = await fetch(`${apiBase}/api/v1${path}`, { method, signal, ...(body === undefined ? {} : { body: JSON.stringify(body) }), headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), Authorization: `Bearer ${kc.token}`, Accept: 'application/json' }, cache: 'no-store', credentials: 'omit', redirect: 'error' })
  if (!res.ok) {
    if (res.status === 401) throw new ApiError(401, '401 — backend tokeni qəbul etmədi. Yenidən cəhd edin və ya çıxış edin.')
    if (res.status === 403) throw new ApiError(403, '403 — bu əməliyyata icazəniz yoxdur.')
    // Avoid exposing raw upstream messages, secrets or HTML in the portal.
    throw new ApiError(res.status, `API sorğusu uğursuz oldu (${res.status}).`)
  }
  if (res.status === 204) return undefined as T
  return await res.json() as T
}
export async function loadPortal(signal?: AbortSignal) {
  const user = readUser(await api('/auth/me', 'GET', signal))
  const apps = visibleApplications(await api('/applications/me', 'GET', signal), user)
  return { user, apps }
}
