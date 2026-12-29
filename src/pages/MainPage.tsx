import { motion } from 'framer-motion'
import {
  Maximize,
  MessageSquareText,
  Music,
  Play,
  Settings,
  Trophy,
  Users,
  UserRound,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppData } from '../store/AppContext'
import { toggleFullscreen } from '../utils/fullscreen'
import { modeLabel } from '../utils/gameLogic'

const menus = [
  { to: '/game', label: '인물 퀴즈', icon: Play },
  { to: '/music', label: '음악 배속 퀴즈', icon: Music },
  { to: '/tmi-quiz', label: '올해의 TMI 퀴즈', icon: MessageSquareText },
  { to: '/persons', label: '인물 관리', icon: UserRound },
  { to: '/tracks', label: '음악 관리', icon: Music },
  { to: '/tmi', label: 'TMI 관리', icon: MessageSquareText },
  { to: '/teams', label: '팀 관리', icon: Users },
  { to: '/settings', label: '게임 설정', icon: Settings },
  { to: '/results', label: '게임 결과', icon: Trophy },
]

export function MainPage() {
  const navigate = useNavigate()
  const { settings, persons, tracks, stories, teams, firebaseEnabled, hostEmail } = useAppData()

  return (
    <div className="stage-shell relative flex h-screen flex-col items-center justify-center bg-ink px-10">
      <div className="pointer-events-none absolute inset-8 rounded-[32px] border border-gold/20" />
      <motion.p
        className="mb-4 text-lg tracking-[0.5em] text-gold"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        YEAR END RECREATION
      </motion.p>
      <motion.h1
        className="font-display text-8xl font-bold tracking-[0.12em] text-ivory"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        {settings.partyTitle}
      </motion.h1>
      <div className="gold-line my-8 w-[520px]" />
      <p className="mb-12 text-3xl tracking-[0.4em] text-gold">{settings.partySubtitle}</p>

      <div className="grid w-full max-w-6xl grid-cols-4 gap-4">
        {menus.map((menu, index) => {
          const Icon = menu.icon
          return (
            <motion.button
              key={menu.to}
              className="flex h-24 items-center justify-center gap-3 rounded-2xl border border-gold/30 bg-panel text-2xl font-bold text-ivory transition hover:border-gold hover:bg-white/5"
              onClick={() => navigate(menu.to)}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Icon className="text-gold" size={32} />
              {menu.label}
            </motion.button>
          )
        })}
        <motion.button
          className="flex h-24 items-center justify-center gap-3 rounded-2xl border border-gold/30 bg-panel text-2xl font-bold text-ivory transition hover:border-gold hover:bg-white/5"
          onClick={() => void toggleFullscreen()}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Maximize className="text-gold" size={32} />
          전체 화면 전환
        </motion.button>
      </div>

      <p className="mt-10 text-lg text-muted">
        인물 {persons.length}명 · 음악 {tracks.length}곡 · 사연 {firebaseEnabled && !hostEmail ? '로그인 후 표시' : `${stories.length}개`} · {teams.length}팀 · 인물 퀴즈 {modeLabel(settings.gameMode)} {settings.timePerQuestion}초 · 음악 퀴즈 {settings.musicTimePerQuestion}초
      </p>
      <button className="mt-4 text-base text-gold underline" onClick={() => navigate('/unplugged')}>
        카페 언플러그드 · 참가자 사연 작성
      </button>
      {firebaseEnabled ? (
        <button className="mt-3 text-base text-gold underline" onClick={() => navigate('/tmi')}>
          {hostEmail ? `사회자 로그인됨 · ${hostEmail}` : '사회자 로그인'}
        </button>
      ) : null}
    </div>
  )
}
