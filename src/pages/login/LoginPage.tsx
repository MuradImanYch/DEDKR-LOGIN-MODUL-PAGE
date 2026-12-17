import { useEffect, useRef, useState, type CSSProperties } from 'react'

import archiveBg from '@/assets/images/archive-bg.jpg'
import boundariesBg from '@/assets/images/boundaries-bg.jpg'
import logo from '@/assets/images/logo-192.png'
import GridBeams, { GridCells } from '@/components/ui/GridBeams'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { cn } from '@/lib/cn'
import LoginRobot from '@/components/support-robot/LoginRobot'
import './login.css'

const grid = `${import.meta.env.BASE_URL}grid.svg`

const ORG_NAME = 'DAŞINMAZ ƏMLAKIN DÖVLƏT KADASTRI VƏ REYESTRİ PUBLİK HÜQUQİ ŞƏXSİ'
const FOOTER = '© 2026 DƏDKR PHŞ - İnformasiya Resurslarının İdarə Edilməsi Departamenti'

/* Sol paneldə növbə ilə dəyişən slaydlar: hər birinin öz fon şəkli, örtüyü, kartın rəngi (login.css → data-slide)
   və sağ paneldə görünən modul adı. Örtük şəklin öz rəngindədir — ağ yazılar və şüşə kart oxunaqlı qalsın. */
type Slide = {
  id: 'archive' | 'boundaries'
  image: string
  overlay: string
  position: string
  titleLines: [string, string]
  /** uzun ad üçün başlıq bir az kiçik yazılır */
  titleScale: number
  beam: string
  cell: string
  /** sağ paneldə aktiv modulun adının altındakı xəttin rəngi */
  line: string
}
const SLIDES: Slide[] = [
  {
    id: 'archive',
    image: archiveBg,
    overlay: 'linear-gradient(135deg, rgba(43, 30, 18, 0.55) 0%, rgba(60, 42, 22, 0.28) 55%, rgba(43, 30, 18, 0.5) 100%)',
    position: 'left center',
    titleLines: ['LOKAL MƏNBƏLƏRDƏ SAXLANILAN', 'MƏLUMATLARIN RƏQƏMSAL ARXİVİ MODULU'],
    // hər iki modulun adı eyni ölçüdə
    titleScale: 0.8,
    beam: '#f6dca8',
    cell: 'rgb(246, 231, 200)',
    line: '#c9a24f',
  },
  {
    id: 'boundaries',
    image: boundariesBg,
    overlay: 'linear-gradient(135deg, rgba(10, 26, 18, 0.5) 0%, rgba(18, 40, 26, 0.18) 55%, rgba(10, 26, 18, 0.48) 100%)',
    // panoramik şəklin sol tərəfi — qırmızı və yaşıl sahələr görünsün
    position: '6% center',
    titleLines: ['ÜMUMİ SƏRHƏDƏ MALİK TORPAQ SAHƏLƏRİNİN', 'MÜƏYYƏN EDİLMƏSİ MODULU'],
    titleScale: 0.8,
    beam: '#d4ecb0',
    cell: 'rgb(220, 238, 196)',
    line: '#5f9e3a',
  },
]
// hər slayd ekranda bu qədər qalır (ms)
const SLIDE_MS = 4500

/** Slaydları dövrlə dəyişir. Tab gizli olanda və ya giriş başlayanda dayanır. */
function useSlideshow(count: number, paused: boolean) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (paused) return
    const id = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % count)
    }, SLIDE_MS)
    return () => window.clearInterval(id)
  }, [count, paused])
  return index
}
const gridLayer: CSSProperties = {
  backgroundImage: `url(${grid})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
}
const rightBg: CSSProperties = {
  backgroundImage: `url(${grid})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
}
/* grid.svg-nin həndəsəsi (viewBox 450×254): şaquli və üfüqi xətlərin koordinatları */
const GRID_W = 450
const GRID_H = 254
const GRID_ROW_Y = 97.01 // qızılı xətt bu üfüqi xəttin üstündə dayanır (2-ci xətt, hündürlüyün ~38%-i)
const GRID_COL = [205.34, 256.6] // mərkəzə ən yaxın kletkanın sol və sağ xətləri
const GRID_NEXT_ROW_Y = 149.32 // qızılı xəttin altındakı növbəti üfüqi xətt — əsas başlıq bu iki xəttin düz ortasındadır

/** Fon "cover + center" ilə yerləşir — kletka xətlərinin ekrandakı piksel mövqeyini hesablayır */
function useGridAnchor(ref: React.RefObject<HTMLElement | null>) {
  const [anchor, setAnchor] = useState<{ lineY: number; nextLineY: number; left: number; right: number; width: number; height: number } | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const { width: W, height: H } = el.getBoundingClientRect()
      const scale = Math.max(W / GRID_W, H / GRID_H)
      const ox = (W - GRID_W * scale) / 2
      const oy = (H - GRID_H * scale) / 2
      setAnchor({ lineY: oy + GRID_ROW_Y * scale, nextLineY: oy + GRID_NEXT_ROW_Y * scale, left: ox + GRID_COL[0] * scale, right: ox + GRID_COL[1] * scale, width: W, height: H })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return anchor
}

const textShadow: CSSProperties = { textShadow: '0 2px 4px rgba(0, 0, 0, 0.18)' }

// Ölçülər (istinad dizayndan): loqo 80px → clamp(80px,12vh,120px); ≤1440px ekranda bir az kiçik
const LOGO_CLASS =
  'h-[80px] w-[80px] object-contain md:h-[clamp(80px,12vh,120px)] md:w-[clamp(80px,12vh,120px)] [@media(max-width:1440px)]:h-[clamp(64px,10vh,88px)] [@media(max-width:1440px)]:w-[clamp(64px,10vh,88px)]'
const ORG_CLASS =
  'm-0 max-w-[540px] relative bottom-2 text-[20px] font-semibold [text-wrap:balance] leading-[1.5] text-navy-900 md:text-[clamp(14px,1.15vw,18px)] [@media(max-width:1440px)]:text-[clamp(14px,1.2vw,17px)]'
const TITLE_CLASS =
  'm-0 text-center text-[21px] font-semibold leading-tight text-navy-900 sm:text-[30px] md:text-[clamp(24px,2.4vw,34px)] [@media(max-width:1440px)]:text-[clamp(22px,2.1vw,30px)]'
// qızılı xətt ilə yuxarı/aşağı blok arasındakı məsafə (28px + 5px)
const DIVIDER_GAP = 45
// qızılı xəttin eni: bir kletkanın enindən bu qədər qısa (px), ortada qalır
const DIVIDER_SHRINK = 100
// loqo qurum adından bu qədər yuxarı qaldırılır (px)
const LOGO_LIFT = 20
// qızılı xətt kletkanın üfüqi xəttinin üstündə qalır; loqo + qurum adı bir az aşağı salınır (px)
const LOGO_SHIFT = 15

/** Sağ panel: hər iki modulun adı alt-alta; sol tərəfdə hansı slayd gedirsə, onun adı seçilir və altından xətt çəkilir */
function ModuleTitles({ activeId, className, style }: { activeId: Slide['id']; className?: string; style?: CSSProperties }) {
  return (
    <div className={cn('flex flex-col items-center gap-7 [@media(max-width:1440px)]:gap-5', className)} style={style}>
      {SLIDES.map((item) => {
        const active = item.id === activeId
        return (
          <h2
            key={item.id}
            data-active={active}
            aria-current={active ? 'true' : undefined}
            style={{ ...textShadow, '--module-line': item.line } as CSSProperties}
            className={`login-module-title ${TITLE_CLASS}`}
          >
            <span className="login-module-text block whitespace-nowrap" style={{ fontSize: `${item.titleScale * 0.98}em` }}>
              {item.titleLines[0]}
              <br />
              {item.titleLines[1]}
            </span>
          </h2>
        )
      })}
    </div>
  )
}

export default function LoginPage({ onLogin, busy, error }: { onLogin: () => void; busy: boolean; error?: string }) {
  const rightRef = useRef<HTMLElement>(null)
  const anchor = useGridAnchor(rightRef)
  const wide = useMediaQuery('(min-width: 1024px)')
  // giriş başlayanda slayd dəyişməsin
  const slideIndex = useSlideshow(SLIDES.length, busy)
  const slide = SLIDES[slideIndex]

  return (
    // Geniş ekranda: sol — forma, sağ — qurumun adı (yan-yana). Dar ekranda sağ hissə formanın altına keçir.
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* ── Sol: arxiv şəkli fonunda neon çərçivəli şüşə kart ── */}
      <section
        data-slide={slide.id}
        className={cn(
          'login-theme relative flex w-full items-center justify-center overflow-hidden p-6 sm:p-10 lg:w-1/2',
          slide.id === 'archive' ? 'bg-[#3a2a18]' : 'bg-[#0f2230]'
        )}
      >
        {/* fon şəkilləri üst-üstə — aktiv olan yavaş-yavaş görünür */}
        {SLIDES.map((item) => (
          <div
            key={item.id}
            aria-hidden="true"
            className={cn('login-slide-bg', item.id === slide.id && 'is-active')}
            style={{ backgroundImage: `${item.overlay}, url(${item.image})`, backgroundPosition: `center, ${item.position}` }}
          />
        ))}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={gridLayer} />

        {/* animasiyalar aktiv şəklin rəngində — qızılı / yaşıl */}
        <GridCells src={grid} count={4} color={slide.cell} opacity={0.16} duration={[2, 10]} />
        <GridBeams src={grid} count={6} color={slide.beam} />

        {/* Kartın arxasında yumşaq işıq ləkələri — şüşə effekti daha aydın görünsün */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-[70%] -translate-y-[60%] rounded-full bg-(--lg-accent)/25 blur-3xl" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-[20%] -translate-y-[20%] rounded-full bg-(--lg-deep)/20 blur-3xl" />

        <div className="login-glass relative z-10 w-full max-w-md p-8 sm:p-8">
          <header className="mb-4 space-y-1 text-center">
            <h1 className="text-2xl font-semibold text-white sm:text-3xl">Daxil olun</h1>
{/*             <p className="text-sm text-[#f6e7c8]/75">Hesabınıza daxil olaraq arxiv məlumatlarından istifadə edin</p>
 */}          </header>
          <p className="mb-5 text-center text-sm leading-relaxed text-white/85">Vahid hesabınızla təhlükəsiz giriş edin.</p>
          {error && <p role="alert" className="mb-4 rounded-xl bg-black/45 p-3 text-sm text-white">{error}</p>}
          <button type="button" disabled={busy} onClick={onLogin} className="group mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-(--lg-btn-from) to-(--lg-deep) text-sm font-semibold text-(--lg-btn-text) transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--lg-light) disabled:opacity-70">
            {busy ? 'Gözləyin…' : 'Daxil olun  →'}
          </button>
        </div>
      </section>

      {/* ── Sağ: loqo, qurumun adı və sistemin adı ── */}
      <section
        ref={rightRef}
        aria-label="Sistem haqqında"
        style={rightBg}
        className="relative flex w-full flex-1 items-center justify-center overflow-hidden bg-white p-6 pb-24 sm:p-10 sm:pb-24 lg:w-1/2 lg:flex-none"
      >
        <GridCells src={grid} count={5} color="rgb(218, 218, 218)" opacity={0.8} duration={[1, 10]} />
        <GridBeams src={grid} count={6} color="#ffffff" />

        {wide && anchor ? (
          /* Geniş ekran: qızılı xətt kletkanın üfüqi xəttinin üstündə, eni bir kletka qədər;
             loqo + qurum adı xəttin üstündə, sistemin adı altında — hamısı həmin kletkanın mərkəzinə görə */
          <div className="absolute inset-0 z-10">
            <div
              className="absolute flex w-[min(620px,calc(100%-40px))] -translate-x-1/2 flex-col items-center gap-3 text-center [@media(max-width:1440px)]:gap-2"
              style={{ left: (anchor.left + anchor.right) / 2, bottom: anchor.height - anchor.lineY + DIVIDER_GAP - LOGO_SHIFT }}
            >
              <img src={logo} alt="DƏDKR PHŞ loqosu" width={120} height={121} className={LOGO_CLASS} style={{ marginBottom: LOGO_LIFT }} />
              <p style={textShadow} className={ORG_CLASS}>
                {ORG_NAME}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="absolute h-[2px] bg-[#e3c27d]"
              style={{ top: anchor.lineY - 1, left: anchor.left + DIVIDER_SHRINK / 2, width: anchor.right - anchor.left - DIVIDER_SHRINK }}
            />
            {/* qızılı xəttin altında hər iki modulun adı — aktiv olanın altından xətt çəkilir */}
            <div
              className="absolute flex w-max -translate-x-1/2 flex-col items-center"
              style={{ left: (anchor.left + anchor.right) / 2, top: anchor.lineY + DIVIDER_GAP - LOGO_SHIFT }}
            >
              <ModuleTitles activeId={slide.id} />
              {/* köməkçi robot — modul adlarının altında; slayda görə: Arxiv (kitabla) / Qonşu sərhədlər (xəritə ilə) */}
              <LoginRobot app={slide.id} hint="Vahid hesabınızla daxil olun" />
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex w-full max-w-[620px] flex-col items-center gap-3 text-center">
            <img src={logo} alt="DƏDKR PHŞ loqosu" width={120} height={121} className={LOGO_CLASS} />
            <p style={textShadow} className={ORG_CLASS}>
              {ORG_NAME}
            </p>
            <span aria-hidden="true" className="my-[33px] h-[2px] w-36 shrink-0 bg-[#e3c27d]" />
            {/* dar ekran: hər iki ad alt-alta */}
            <ModuleTitles activeId={slide.id} className="max-w-full overflow-x-auto" />
            <LoginRobot app={slide.id} hint="Vahid hesabınızla daxil olun" />
          </div>
        )}

        <footer className="absolute inset-x-0 bottom-6 z-10 px-6 text-center text-xs font-medium text-ink sm:text-sm">{FOOTER}</footer>
      </section>


    </div>
  )
}