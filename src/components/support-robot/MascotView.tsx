import type { CSSProperties } from 'react'

import { cn } from '@/lib/cn'
import './mascot.css'

/** Pozanın parametrləri. Göz yerləri piksel analizi ilə tapılıb (faizlə — ölçü dəyişsə də düz qalır):
 *  cx/cy — iki gözün ortası, gap — gözlər arası məsafə, eye — göz ölçüsü (şəklin eninə görə %), angle — başın əyilməsi */
export type PoseConfig = {
  src: string
  ratio: number
  cx: number
  cy: number
  gap: number
  eye: number
  angle: number
  /** Ayrıca hərəkət edən əl (şəkildən ayrılıb) + biləyin yeri (fırlanma nöqtəsi, % ilə) */
  hand?: { src: string; pivotX: number; pivotY: number }
  /** Yerində sabit dursun (üzmə, dönmə, hoppanma, kölgə yoxdur) — məs. xəttdən tutub boylananda */
  still?: boolean
  /** Xəttə bağlanan düz kənarın yeri (şəklin enindən %) */
  edgeX?: number
  /** false — gözlər şəkildə çəkilib, CSS gözlər göstərilmir */
  eyes?: boolean
}

/** Robotun görünüşü: şəkil + (varsa) yellənən əl + canlı CSS gözlər (qırpır, baxır, gülümsəyir) + kölgə */
export default function MascotView({
  pose,
  p,
  smiling = false,
  className,
  style,
}: {
  /** CSS sinfi üçün ad (mascot--<pose>) */
  pose: string
  p: PoseConfig
  smiling?: boolean
  className?: string
  style?: CSSProperties
}) {
  // Yumru göz bir az kiçik olsun (orijinal qövs gözlər enli idi)
  const eyeOfPair = ((p.eye * 0.82) / p.gap) * 100

  return (
    <span
      // key → poza dəyişəndə yeni şəkil "pop" animasiyası ilə gəlir
      key={pose}
      className={cn('mascot', `mascot--${pose}`, p.still && 'mascot--still', smiling && 'mascot--smiling', className)}
      style={{ aspectRatio: String(p.ratio), ...style }}
    >
      {/* hop → arabir hoppanır; body → üzür, nəfəs alır, 3D yan-yana dönür */}
      <span className="mascot__hop">
      <span className="mascot__body">
        <img src={p.src} alt="" draggable={false} className="mascot__img" />

        {/* Əl ayrıca qatdadır — bilək ətrafında yellənir (salamlaşma) */}
        {p.hand && (
          <img
            src={p.hand.src}
            alt=""
            draggable={false}
            className="mascot__img mascot__hand"
            style={{ transformOrigin: `${p.hand.pivotX}% ${p.hand.pivotY}%` }}
          />
        )}

        {/* Gözlər: yumru, qırpır, sağa-sola baxır, arabir gülümsəyir (∩ ∩) */}
        {p.eyes !== false && (
        <span
          className="mascot__eyes"
          style={
            {
              left: `${p.cx}%`,
              top: `${p.cy}%`,
              width: `${p.gap}%`,
              '--mascot-angle': `${p.angle}deg`,
              '--mascot-eye': `${eyeOfPair}%`,
            } as CSSProperties
          }
        >
          <span className="mascot__eye mascot__eye--left">
            <span className="mascot__eye-round" />
            <span className="mascot__eye-smile" />
          </span>
          <span className="mascot__eye mascot__eye--right">
            <span className="mascot__eye-round" />
            <span className="mascot__eye-smile" />
          </span>
        </span>
        )}
      </span>
      </span>
      {/* Yerə düşən kölgə — robot qalxanda kiçilir */}
      <span className="mascot__shadow" />
    </span>
  )
}