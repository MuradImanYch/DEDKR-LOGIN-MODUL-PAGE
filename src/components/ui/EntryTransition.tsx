import { createPortal } from 'react-dom'
import type { CSSProperties } from 'react'

import '@/pages/login/login.css'

const grid = `${import.meta.env.BASE_URL}grid.svg`
const FOOTER = '2026 DƏDKR PHŞ - İnformasiya Resurslarının İdarə Edilməsi Departamenti'

/** Keçid ekranının müddəti (login.css-dəki zaman xətti ilə eyni) */
export const ENTRY_TRANSITION_MS = 2250

/** Keçid ekranının rəng dəsti: fon şəkli, onun üstündəki örtük və işıq rəngləri */
export type EntryTone = {
  image: string
  /** şəklin üstündəki örtük, məs. 'rgba(36, 26, 16, 0.82)' */
  shade: string
  accent: string
  highlight: string
  deep: string
}

export const ARCHIVE_TONE: Omit<EntryTone, 'image'> = {
  shade: 'rgba(36, 26, 16, 0.82)',
  accent: '#e9c98f',
  highlight: '#fff3d6',
  deep: '#c9954e',
}
export const BOUNDARIES_TONE: Omit<EntryTone, 'image'> = {
  shade: 'rgba(10, 26, 18, 0.84)',
  accent: '#b7da8a',
  highlight: '#f2fbe4',
  deep: '#5f9238',
}

/** Pərdə verilən nöqtədən dairəvi açılır, ortada başlıq söz-söz yazılır, sonra yox olur.
 *  Girişdən sonra (qurumun adı) və modul seçiləndə (modulun adı) istifadə olunur. */
export default function EntryTransition({ origin, title, tone }: { origin: { x: number; y: number }; title: string; tone: EntryTone }) {
  const style = {
    '--origin-x': `${origin.x}px`,
    '--origin-y': `${origin.y}px`,
    '--tr-accent': tone.accent,
    '--tr-highlight': tone.highlight,
    '--tr-deep': tone.deep,
    backgroundImage: `url(${grid}), linear-gradient(${tone.shade}, ${tone.shade}), url(${tone.image})`,
    backgroundSize: 'cover, cover, cover',
  } as CSSProperties

  return createPortal(
    <div className="login-transition" style={style} role="status" aria-live="polite">
      <div className="login-transition__content">
        <h2 className="login-transition__title">
          {title.split(' ').map((word, index) => (
            <span key={index}>
              <span className="login-transition__word" style={{ '--delay': `${0.38 + index * 0.11}s` } as CSSProperties}>
                {word}
              </span>{' '}
            </span>
          ))}
        </h2>
        <span className="login-transition__line" />
        <p className="login-transition__footer">{FOOTER}</p>
      </div>
    </div>,
    document.body
  )
}
