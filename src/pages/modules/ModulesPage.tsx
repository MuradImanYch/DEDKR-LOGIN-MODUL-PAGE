import { Archive, ArrowRight, Loader2, LogOut, Map as MapIcon, LayoutGrid, RefreshCw, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'

import archiveBg from '@/assets/images/archive-bg.jpg'
import boundariesBg from '@/assets/images/boundaries-bg.jpg'
import logo from '@/assets/images/logo-192.png'
import EntryTransition, { ARCHIVE_TONE, BOUNDARIES_TONE, ENTRY_TRANSITION_MS, type EntryTone } from '@/components/ui/EntryTransition'
import GridBeams, { GridCells } from '@/components/ui/GridBeams'
import { cn } from '@/lib/cn'
import { type Application, type CurrentUser, safeLaunchUrl } from '@/auth/catalog'
import './modules.css'

const grid = `${import.meta.env.BASE_URL}grid.svg`
const ORG_NAME = 'DAŞINMAZ ƏMLAKIN DÖVLƏT KADASTRI VƏ REYESTRİ PUBLİK HÜQUQİ ŞƏXSİ'
const FOOTER = '© 2026 DƏDKR PHŞ - İnformasiya Resurslarının İdarə Edilməsi Departamenti'

type ModuleItem = {
  id: 'archive' | 'boundaries' | 'generic'
  uid: string
  url: string | null
  number: string
  title: string
  /** keçid animasiyasında söz-söz yazılan ad */
  transitionTitle: string
  tone: EntryTone
  description: string
  icon: LucideIcon
  image: string
  /** panoramik şəklin hansı hissəsi görünsün */
  position: string
}

const DESIGNS: Record<string, Omit<ModuleItem, 'uid' | 'url' | 'number'>> = {
  'digital-archive': {
    id: 'archive',
    title: 'Lokal mənbələrdə saxlanılan məlumatların rəqəmsal arxivi modulu',
    transitionTitle: 'LOKAL MƏNBƏLƏRDƏ SAXLANILAN MƏLUMATLARIN RƏQƏMSAL ARXİVİ MODULU',
    tone: { ...ARCHIVE_TONE, image: archiveBg },
    description: 'Arxiv sənədlərində axtarış, baxış və axtarış tarixçəsi',
    icon: Archive,
    image: archiveBg,
    position: 'left center',
  },
  'parcel-neighbors': {
    id: 'boundaries',
    title: 'Ümumi sərhədə malik torpaq sahələrinin müəyyən edilməsi modulu',
    transitionTitle: 'ÜMUMİ SƏRHƏDƏ MALİK TORPAQ SAHƏLƏRİNİN MÜƏYYƏN EDİLMƏSİ MODULU',
    tone: { ...BOUNDARIES_TONE, image: boundariesBg },
    description: 'Qonşu torpaq sahələrinin ümumi sərhədlərinin təhlili',
    icon: MapIcon,
    image: boundariesBg,
    position: '8% center',
  },
}

function toModule(app: Application, index: number): ModuleItem {
  const known = (key: string) => Object.prototype.hasOwnProperty.call(DESIGNS, key) ? DESIGNS[key] : undefined
  const design = known(app.clientId) ?? known(app.code) ?? {
    id: 'generic' as const, title: app.name, transitionTitle: app.name.toLocaleUpperCase('az'),
    description: app.description || 'Tətbiqə keçid', icon: LayoutGrid, image: archiveBg,
    position: 'center', tone: { ...ARCHIVE_TONE, image: archiveBg },
  }
  return { ...design, title: app.name, transitionTitle: app.name.toLocaleUpperCase('az'), description: app.description || design.description, uid: app.uid, number: String(index + 1).padStart(2, '0'), url: safeLaunchUrl(app.baseUrl) }
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase('az'))
    .join('') || '?'

function ModuleCard({ item, index, onOpen, note }: { item: ModuleItem; index: number; onOpen: (event: MouseEvent<HTMLButtonElement>) => void; note?: string }) {
  const Icon = item.icon
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={!item.url}
      data-tone={item.id}
      style={{ '--enter-delay': `${0.15 + index * 0.12}s` } as CSSProperties}
      className="module-card group relative flex min-h-[340px] w-full flex-col overflow-hidden rounded-[22px] text-left lg:min-h-[310px]"
    >
      {/* fon şəkli — üzərinə gələndə yavaş yaxınlaşır */}
      <span
        aria-hidden="true"
        className="module-card__image absolute inset-0"
        style={{ backgroundImage: `url(${item.image})`, backgroundPosition: item.position }}
      />
      <span aria-hidden="true" className="module-card__shade absolute inset-0" />
      <span
        aria-hidden="true"
        className="absolute inset-0 opacity-60 mix-blend-soft-light"
        style={{ backgroundImage: `url(${grid})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />

      {/* yuxarı: sıra nömrəsi */}
      <span className="relative z-10 flex items-center gap-3 p-6 sm:p-7">
        <span className="module-card__number text-sm font-semibold tracking-[0.2em]">{item.number}</span>
        <span aria-hidden="true" className="module-card__rule h-px w-10" />
      </span>

      {/* aşağı: şüşə panel — ikon, ad, təsvir, keçid düyməsi */}
      <span className="module-card__panel relative z-10 mx-4 mb-4 mt-auto flex flex-col gap-4 rounded-2xl p-5 sm:mx-5 sm:mb-5 sm:p-6">
        <span className="flex items-start gap-4">
          <span className="module-card__icon flex h-12 w-12 shrink-0 items-center justify-center rounded-xl">
            <Icon size={24} strokeWidth={1.75} />
          </span>
          <span className="min-w-0">
            <span className="block text-[17px] font-semibold leading-snug text-white [text-wrap:balance] sm:text-[19px]">{item.title}</span>
            <span className="module-card__desc mt-1.5 block text-sm">{item.description}</span>
          </span>
        </span>
        <span className="flex items-center justify-between gap-3 border-t border-white/15 pt-4">
          <span className="module-card__cta text-sm font-semibold">{item.url ? "Modula daxil ol" : "Keçid ünvanı mövcud deyil"}</span>
          <span className="module-card__arrow flex h-10 w-10 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-1">
            <ArrowRight size={18} />
          </span>
        </span>
        {note && (
          <span role="status" className="rounded-lg bg-black/30 px-3 py-2 text-xs text-white/85">
            {note}
          </span>
        )}
      </span>
    </button>
  )
}

/** Girişdən sonra: istifadəçi işləyəcəyi modulu seçir */
export default function ModulesPage({ user, apps, onLogout, onReload, busy, onManage }: { onManage?: () => void; user: CurrentUser; apps: Application[]; onLogout: () => void; onReload: () => void; busy: boolean }) {
  const [entering, setEntering] = useState<{ item: ModuleItem; origin: { x: number; y: number } } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const name = user.fullName || user.username
  const modules = apps.map(toModule)
  const open = (item: ModuleItem, event: MouseEvent<HTMLButtonElement>) => {
    if (entering || !item.url) return
    const url = item.url
    const rect = event.currentTarget.getBoundingClientRect()
    const origin = event.clientX || event.clientY ? { x: event.clientX, y: event.clientY } : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { window.location.assign(url); return }
    setEntering({ item, origin })
    timer.current = window.setTimeout(() => window.location.assign(url), ENTRY_TRANSITION_MS)
  }

  return (
    <div
      className="relative flex min-h-screen flex-col overflow-hidden bg-white"
      style={{ backgroundImage: `url(${grid})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
      <GridCells src={grid} count={5} color="rgb(218, 218, 218)" opacity={0.8} duration={[1, 10]} />
      <GridBeams src={grid} count={6} color="#ffffff" />

      {/* ── Yuxarı zolaq: qurum + istifadəçi ── */}
      <header className="modules-enter relative z-10 flex items-center justify-between gap-4 px-5 py-4 sm:px-10 sm:py-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <img src={logo} alt="DƏDKR PHŞ loqosu" width={52} height={52} className="h-11 w-11 shrink-0 object-contain sm:h-[52px] sm:w-[52px]" />
          <p className="m-0 hidden max-w-[360px] text-[13px] font-semibold leading-snug text-navy-900 sm:block">{ORG_NAME}</p>
        </div>
        {user && (
          <div className="flex items-center gap-2 rounded-2xl border border-navy-100 bg-white/80 py-1.5 pl-1.5 pr-1.5 backdrop-blur-sm sm:pr-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-50 text-sm font-semibold text-navy-800 ring-1 ring-navy-100">
              {initials(name)}
            </span>
            <span className="hidden max-w-[200px] truncate text-sm font-semibold text-navy-900 sm:block">{name}</span>
            {onManage && <button type="button" onClick={onManage} className="rounded-xl px-3 py-2 text-sm font-semibold hover:bg-navy-50">İstifadəçilər</button>}
            <button type="button" onClick={onReload} disabled={busy} title="Yenilə" aria-label="Yenilə" className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-navy-50"><RefreshCw size={17}/></button>
            <button
              type="button"
              onClick={onLogout}
              disabled={busy}
              aria-label="Çıxış"
              title="Çıxış"
              className="ml-1 flex h-9 w-9 items-center justify-center rounded-xl text-navy-800 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
            >
              {busy ? <Loader2 size={18} className="animate-spin" /> : <LogOut size={18} />}
            </button>
          </div>
        )}
      </header>

      {/* ── Orta: salamlama + modullar ── */}
      <main className="relative z-10 flex flex-1 flex-col items-center px-5 pb-20 pt-2 sm:px-10 lg:justify-center lg:pt-0">
        <div className="modules-enter mb-8 flex flex-col items-center text-center sm:mb-10" style={{ '--enter-delay': '0.05s' } as CSSProperties}>
          <span aria-hidden="true" className="mb-5 h-[2px] w-16 bg-[#e3c27d]" />
          <h1 className="m-0 text-[22px] font-semibold text-navy-900 sm:text-[25px]">
          İşləmək istədiyiniz modulu seçin
          </h1>
          <p className="mt-3 text-sm text-navy-700 sm:text-base">Səlahiyyətinizə uyğun sistem modullarından birini seçin</p>
        </div>

        {modules.length === 0 ? <div className="portal-notice"><h2 className="font-semibold">Sizə aktiv tətbiq təyin edilməyib.</h2><p className="mt-2 text-sm text-navy-700">Keycloak-da giriş icazələrini, tətbiqin aktivliyini və Home URL parametrini yoxlayın.</p><button className="mt-4 rounded-xl border border-navy-200 px-4 py-2 text-sm" onClick={onReload} disabled={busy}>Yenilə</button></div> :
        <div className={cn('grid w-full max-w-[1180px] grid-cols-1 gap-6 lg:gap-8', modules.length === 1 ? 'lg:max-w-[580px]' : modules.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3 xl:max-w-[1480px]', modules.length <= 2 ? 'lg:min-h-[min(58vh,540px)]' : 'auto-rows-[minmax(340px,1fr)]')}>
          {modules.map((item, index) => (
            <ModuleCard key={item.uid} item={item} index={index} onOpen={(event) => open(item, event)} />
          ))}
        </div>}
      </main>

      <footer className="relative z-10 px-6 pb-6 text-center text-xs font-medium text-ink sm:text-sm">{FOOTER}</footer>

      {entering && <EntryTransition origin={entering.origin} title={entering.item.transitionTitle} tone={entering.item.tone} />}
    </div>
  )
}
