import { cn } from '@/lib/cn'
import MascotView from './MascotView'
import { BOOK_POSE, MAP_POSE } from './moduleRobots'
import { ROBOT_NAMES } from './names'
import './login-robot.css'

// login üçün yalnız iki şəkil yüklənir (bütün pozalar yox)
const POSES = [
  { id: 'archive', pose: 'book', p: BOOK_POSE },
  { id: 'boundaries', pose: 'map', p: MAP_POSE },
] as const

/**
 * Login səhifəsinin sağ panelində, modul adlarının altında duran köməkçi.
 * Slayd dəyişəndə robot da dəyişir: Arxiv — kitabla "Arxiv köməkçisi",
 * Qonşu sərhədlər — holoqram xəritə ilə "Qonşu sərhədlər köməkçisi" (yumşaq keçidlə).
 * Alçaq ekranda (hündürlük < 700px) gizlənir.
 */
export default function LoginRobot({ app, hint = 'Məlumatlarınızı daxil edin' }: { app: 'archive' | 'boundaries'; hint?: string }) {
  return (
    <div className="lr-root" aria-hidden="true">
      {/* balon — açar dəyişəndə yenidən "pop" ilə çıxır */}
      <span key={app} className="lr-bubble">
        <span className="lr-bubble__name">{ROBOT_NAMES[app]}</span>
        {hint}
      </span>
      {/* hər iki robot üst-üstə — aktiv olan görünür; gözləri canlıdır (qırpır, baxır, gülümsəyir) */}
      {POSES.map((item) => (
        <span key={item.id} className={cn('lr-img', item.id === app && 'is-active')}>
          <MascotView pose={item.pose} p={item.p} />
        </span>
      ))}
    </div>
  )
}
