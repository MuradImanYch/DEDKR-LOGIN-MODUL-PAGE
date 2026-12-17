import type { PoseConfig } from './MascotView'
// ?inline — server .webp verməsə də (IIS MIME) robot görünsün
import bookImg from './assets/mascot-book.webp?inline'
import mapImg from './assets/mascot-map.webp?inline'

/* Modulların robotları (qulaqcıqsız). Şəkillərdəki gözlər silinib — gözləri CSS çəkir (DSD robotu kimi
   qırpır, sağa-sola baxır, arabir gülümsəyir). Göz yerləri silinmiş gözlərin mərkəzlərindən hesablanıb. */

/** Arxiv — Qonşu sərhədlər robotunun eynisi, holoqram xəritənin yerinə "ARXİV" kitabı (göz yerləri də eynidir) */
export const BOOK_POSE: PoseConfig = { src: bookImg, ratio: 313 / 375, cx: 65.55, cy: 38.45, gap: 21.75, eye: 11, angle: 13.4 }

/** Qonşu sərhədlər — holoqram xəritə tutur */
export const MAP_POSE: PoseConfig = { src: mapImg, ratio: 313 / 375, cx: 65.55, cy: 38.45, gap: 21.75, eye: 11, angle: 13.4 }
