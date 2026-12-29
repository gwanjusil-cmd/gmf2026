import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TmiStage } from '../components/game/TmiStage'
import { Button } from '../components/ui/Button'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { Modal } from '../components/ui/Modal'
import { useKeyboard } from '../hooks/useKeyboard'
import { useTmiSession } from '../hooks/useTmiSession'
import { useAppData } from '../store/AppContext'
import { toggleFullscreen } from '../utils/fullscreen'

export function TmiGamePage() {
  const navigate = useNavigate()
  const app = useAppData()
  const session = useTmiSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const game = session.snapshot.game

  useEffect(() => {
    if (game.phase === 'idle') void session.startGame()
    // TMI 게임 화면 진입 시 한 번만 준비한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onKey = useCallback(
    (event: KeyboardEvent) => {
      const key = event.key
      if (key === ' ' || key === 'Spacebar') {
        event.preventDefault()
        if (game.phase === 'ready') void session.startCountdown()
        else void session.togglePause()
      } else if (key === 'Enter') void session.nextQuestion()
      else if (key === 'r' || key === 'R') void session.restartQuestion()
      else if (key === 'a' || key === 'A') void session.revealAuthor()
      else if (key === 'f' || key === 'F') void toggleFullscreen()
      else if (key === 's' || key === 'S') void session.toggleScoreboard()
      else if (key === 'Escape') {
        if (game.phase === 'playing' || game.phase === 'countdown') void session.pauseGame()
        setMenuOpen(true)
      }
    },
    [game.phase, session],
  )
  useKeyboard(onKey)

  const openAudience = () => {
    window.open(`${window.location.origin}${window.location.pathname}#/tmi-audience`, 'tmi-audience-screen', 'width=1920,height=1080')
  }

  return (
    <div className="grid h-screen grid-cols-[1fr_420px] bg-ink">
      <div className="relative h-screen overflow-hidden border-r border-gold/20">
        <TmiStage view={session.view} />
      </div>
      <aside className="flex h-screen flex-col gap-3 overflow-auto bg-panel p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gold">TMI 사회자</h1>
          <Button variant="ghost" className="px-3 py-2 text-sm" onClick={() => navigate('/')}>
            메인
          </Button>
        </div>
        {session.warning ? <p className="rounded-xl bg-crimson/20 p-3 text-sm text-ivory">{session.warning}</p> : null}

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="text-sm text-muted">현재 주인공</p>
          <p className="text-3xl font-black text-gold">{session.currentStory?.authorName ?? '-'}</p>
          <p className="mt-2 text-sm text-muted">사회자만 확인합니다. 참가자는 구두로 맞힙니다.</p>
        </section>

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="mb-2 text-sm text-muted">다음 사연</p>
          <p className="text-xl font-bold">{session.nextStory ? '준비됨' : '없음'}</p>
        </section>

        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => void session.startCountdown()}>시작</Button>
          <Button variant="ghost" onClick={() => void session.togglePause()}>
            일시정지
          </Button>
          <Button variant="ghost" onClick={() => void session.revealAuthor()}>
            주인공 공개 (A)
          </Button>
          <Button variant="ghost" onClick={() => void session.nextQuestion()}>
            다음 (Enter)
          </Button>
          <Button variant="ghost" onClick={() => void session.restartQuestion()}>
            다시 시작 (R)
          </Button>
        </div>

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="mb-2 text-sm text-muted">팀 점수 수동 변경</p>
          {session.snapshot.teams.map((team, index) => (
            <div key={team.id} className="mb-2 flex items-center justify-between gap-2">
              <span className="text-left font-bold" style={{ color: team.color }}>
                {index + 1}. {team.name} · {team.score}
              </span>
              <div className="flex gap-1">
                <Button variant="ghost" className="px-2 py-1 text-sm" onClick={() => void session.adjustScore(team.id, app.settings.correctScore)}>
                  +{app.settings.correctScore}
                </Button>
                <Button variant="ghost" className="px-2 py-1 text-sm" onClick={() => void session.adjustScore(team.id, -app.settings.correctScore)}>
                  -{app.settings.correctScore}
                </Button>
              </div>
            </div>
          ))}
        </section>

        <Button variant="ivory" onClick={openAudience}>
          관객 화면 열기
        </Button>
        <Button variant="ghost" onClick={() => void toggleFullscreen()}>
          전체 화면
        </Button>
      </aside>

      <Modal open={menuOpen} title="게임 메뉴" onClose={() => setMenuOpen(false)}>
        <div className="flex flex-col gap-3">
          <Button onClick={() => setMenuOpen(false)}>계속하기</Button>
          <Button variant="ghost" onClick={() => void session.toggleScoreboard()}>
            점수판
          </Button>
          <Button variant="ghost" onClick={openAudience}>
            관객 화면 열기
          </Button>
          <Button variant="danger" onClick={() => setConfirmReset(true)}>
            게임 초기화
          </Button>
          <Button variant="ghost" onClick={() => navigate('/')}>
            메인으로
          </Button>
        </div>
      </Modal>
      <ConfirmModal
        open={confirmReset}
        title="게임 초기화"
        message="현재 진행 중인 TMI 퀴즈만 초기화할까요?"
        danger
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          void session.resetGame()
          setConfirmReset(false)
          navigate('/')
        }}
      />
    </div>
  )
}
