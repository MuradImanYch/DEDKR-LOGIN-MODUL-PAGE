import { useEffect, useRef, useState } from 'react'
import { initSession, kc, login, logout, refresh, loadPortal } from './auth/session'
import type { CurrentUser, Application } from './auth/catalog'
import LoginPage from './pages/login/LoginPage'
import ModulesPage from './pages/modules/ModulesPage'
import BusinessAdmin from './pages/modules/BusinessAdmin'
import logo from './assets/images/logo-192.png'

type PortalData = { user: CurrentUser; apps: Application[] }
function message(error: unknown) { return error instanceof Error ? error.message : 'Bağlantı uğursuz oldu.' }
export default function App() {
  const [adminOpen,setAdminOpen] = useState(false)
  const [ready,setReady] = useState(false)
  const [authenticated,setAuthenticated] = useState(false)
  const [data,setData] = useState<PortalData|null>(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const operation = useRef(0)
  const inFlight = useRef<AbortController|null>(null)
  const working = useRef(false)
  const stopped = useRef(false)
  const mounted = useRef(true)
  async function reload(forceRefresh = false) {
    if (working.current || stopped.current || !kc.authenticated) return
    working.current = true; setBusy(true); setError('')
    const seq = ++operation.current
    const controller = new AbortController(); inFlight.current = controller
    try {
      await refresh(forceRefresh ? -1 : 30)
      const next = await loadPortal(controller.signal)
      if (mounted.current && seq === operation.current && !stopped.current) { setData(next); setAuthenticated(true) }
    } catch(e) {
      if (mounted.current && seq === operation.current && !controller.signal.aborted) { setData(null); setError(message(e)); setAuthenticated(Boolean(kc.authenticated)); stopped.current = true }
    } finally { if (seq === operation.current) { working.current = false; if(mounted.current) setBusy(false); inFlight.current = null } }
  }
  function endSession() {
    stopped.current = true; ++operation.current; inFlight.current?.abort(); working.current = false
    if (mounted.current) { setData(null); setAuthenticated(false); setBusy(false) }
  }
  useEffect(() => {
    mounted.current = true
    kc.onAuthLogout = endSession
    void initSession().then(async ok => {
      if (!mounted.current) return
      setAuthenticated(ok); setReady(true)
      if(ok) await reload()
    }).catch(e => { if(mounted.current) { setReady(true); setError(message(e)) } })
    const timer = window.setInterval(async () => {
      if (working.current || stopped.current || !kc.authenticated) return
      try { if(await refresh(30)) await reload() }
      catch(e) { if(mounted.current) { endSession(); setError(message(e)); } }
    },15000)
    // Refresh timer handles expiry. No automatic login/refresh loop after a 401.
    return () => { mounted.current = false; ++operation.current; inFlight.current?.abort(); working.current = false; window.clearInterval(timer); kc.onAuthLogout = undefined }
  },[])
  function retry() { stopped.current = false; void reload(true) }
  async function doLogin() { setBusy(true); setError(''); try { await login() } catch(e) { setBusy(false); setError(message(e)) } }
  async function doLogout() {
    stopped.current = true; ++operation.current; inFlight.current?.abort(); working.current = false
    setData(null); setBusy(true); setError('')
    try { await logout() }
    catch(e) { setBusy(false); setError(message(e)); }
  }
  if(!ready) return <div className="flex min-h-screen flex-col items-center justify-center gap-5"><img src={logo} className="h-20 w-20" alt="DƏDKR"/><p role="status">Sessiya yoxlanılır…</p></div>
  if(!authenticated) return <LoginPage busy={busy} error={error} onLogin={()=>void doLogin()}/>
  if(!data) return <main className="flex min-h-screen flex-col items-center justify-center p-6"><div className="portal-notice"><img src={logo} className="mx-auto mb-4 h-16 w-16" alt="DƏDKR"/><h1 className="text-xl font-semibold">{error?'Bağlantı xətası':'Modullar yüklənir…'}</h1>{error&&<p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}<div className="mt-5 flex flex-wrap justify-center gap-3"><button disabled={busy} onClick={retry} className="rounded-lg bg-navy-900 px-4 py-2 text-white disabled:opacity-50">Yenidən cəhd et</button><button disabled={busy} onClick={()=>void doLogout()} className="rounded-lg border border-navy-200 px-4 py-2">Çıxış</button></div></div></main>
  const canManage = data.user.permissions.includes('users.manage') && data.user.permissions.includes('roles.manage')
  if (canManage && adminOpen) return <BusinessAdmin onBack={() => setAdminOpen(false)}/>
  return <ModulesPage onManage={canManage ? () => setAdminOpen(true) : undefined} user={data.user} apps={data.apps} busy={busy} onLogout={()=>void doLogout()} onReload={retry}/>
}
