import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { StageView } from '../components/game/StageView'
import { Button } from '../components/ui/Button'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { Modal } from '../components/ui/Modal'
import { useGameSession } from '../hooks/useGameSession'
import { useImageUrl } from '../hooks/useImageUrl'
import { useKeyboard } from '../hooks/useKeyboard'
import { useAppData } from '../store/AppContext'
import { toggleFullscreen } from '../utils/fullscreen'
import { remainingQueue } from '../utils/gameLogic'

export function GamePage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const app = useAppData()
  const session = useGameSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const game = session.snapshot.game

  useEffect(() => {
    if (game.phase === 'idle') {
      const tie = params.get('tie')
      void session.startGame(tie ? tie.split(',').filter(Boolean) : undefined)
    }
    // 게임 화면 진입 시 한 번만 준비한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (game.phase === 'finished') {
      navigate('/results')
    }
  }, [game.phase, navigate])

  const onKey = useCallback(
    (event: KeyboardEvent) => {
      const key = event.key
      if (key === ' ' || key === 'Spacebar') {
        event.preventDefault()
        if (game.phase === 'ready') void session.startCountdown()
        else void session.togglePause()
      } else if (key === 'o' || key === 'O') {
        void session.judgeCorrect()
      } else if (key === 'x' || key === 'X') {
        void session.judgeWrong()
      } else if (key === 'p' || key === 'P') {
        void session.judgePass()
      } else if (key === 'Enter') {
        void session.nextQuestion()
      } else if (key === 'r' || key === 'R') {
        void session.restartQuestion()
      } else if (key === 'a' || key === 'A') {
        void session.revealAnswer()
      } else if (key === 'n' || key === 'N') {
        void session.advanceRevealStage()
      } else if (key === 'f' || key === 'F') {
        void toggleFullscreen()
      } else if (key === 's' || key === 'S') {
        void session.toggleScoreboard()
      } else if (key === 'Escape') {
        if (game.phase === 'playing' || game.phase === 'countdown') void session.pauseGame()
        setMenuOpen(true)
      } else if (key >= '1' && key <= '9') {
        void session.selectTeam(Number(key) - 1)
      } else if (key === '0') {
        void session.selectTeam(9)
      }
    },
    [game.phase, session],
  )

  useKeyboard(onKey)

  const openAudience = () => {
    window.open(`${window.location.origin}${window.location.pathname}#/audience`, 'audience-screen', 'width=1920,height=1080')
  }

  return (
    <div className="grid h-screen grid-cols-[1fr_420px] bg-ink">
      <div className="relative h-screen overflow-hidden border-r border-gold/20">
        <StageView view={session.view} onImageError={() => void session.markImageError()} />
      </div>
      <aside className="flex h-screen flex-col gap-3 overflow-auto bg-panel p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gold">사회자 화면</h1>
          <Button variant="ghost" className="px-3 py-2 text-sm" onClick={() => navigate('/')}>
            메인
          </Button>
        </div>
        {session.warning ? <p className="rounded-xl bg-crimson/20 p-3 text-sm text-ivory">{session.warning}</p> : null}
        {game.imageError ? (
          <Button variant="danger" onClick={() => void session.skipBrokenQuestion()}>
            이미지 오류 · 다음 문제로
          </Button>
        ) : null}

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="text-sm text-muted">현재 정답</p>
          <p className="text-3xl font-black text-gold">{session.currentPerson?.name ?? '-'}</p>
          <p className="text-sm text-muted">{session.currentPerson?.hint || '힌트 없음'}</p>
        </section>

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="mb-2 text-sm text-muted">다음 문제 미리보기</p>
          {session.nextPerson ? <HostThumb imageId={session.nextPerson.imageId} name={session.nextPerson.name} /> : <p>없음</p>}
        </section>

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="text-sm text-muted">진행 상태</p>
          <p className="text-lg">
            {phaseLabel(game.phase)} · {game.currentRound}라운드 · {session.view.questionNumber}번
          </p>
          {game.mode === 'relay' ? (
            <p className="text-gold">
              릴레이 {game.relayProgress}/{game.relayTarget}
            </p>
          ) : null}
        </section>

        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => void session.startCountdown()}>시작</Button>
          <Button variant="ghost" onClick={() => void session.togglePause()}>
            일시정지
          </Button>
          <Button variant="success" onClick={() => void session.judgeCorrect()}>
            정답 (O)
          </Button>
          <Button variant="danger" onClick={() => void session.judgeWrong()}>
            오답 (X)
          </Button>
          <Button variant="ghost" onClick={() => void session.judgePass()}>
            패스 (P)
          </Button>
          <Button variant="ghost" onClick={() => void session.nextQuestion()}>
            다음 (Enter)
          </Button>
          <Button variant="ghost" onClick={() => void session.revealAnswer()}>
            정답 공개 (A)
          </Button>
          <Button variant="ghost" onClick={() => void session.advanceRevealStage()}>
            다음 단계 (N)
          </Button>
          <Button variant="ghost" onClick={() => void session.restartQuestion()}>
            다시 시작 (R)
          </Button>
        </div>

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="mb-2 text-sm text-muted">팀 점수 수동 변경</p>
          <div className="space-y-2">
            {session.snapshot.teams.map((team, index) => (
              <div key={team.id} className="flex items-center justify-between gap-2">
                <button className="text-left font-bold" style={{ color: team.color }} onClick={() => void session.selectTeam(index)}>
                  {index + 1}. {team.name} · {team.score}
                </button>
                <div className="flex gap-1">
                  <Button variant="ghost" className="px-2 py-1 text-sm" onClick={() => void session.adjustScore(team.id, 10)}>
                    +10
                  </Button>
                  <Button variant="ghost" className="px-2 py-1 text-sm" onClick={() => void session.adjustScore(team.id, -10)}>
                    -10
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="mb-2 text-sm text-muted">남은 문제 {remainingQueue(game).length}개</p>
          <div className="max-h-32 space-y-1 overflow-auto text-sm">
            {remainingQueue(game)
              .slice(0, 12)
              .map((id) => {
                const person = app.persons.find((item) => item.id === id)
                return <p key={id}>{person?.name ?? id}</p>
              })}
          </div>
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
        message="현재 진행 중인 게임과 점수를 초기화할까요?"
        danger
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          void app.resetScores()
          setConfirmReset(false)
          navigate('/')
        }}
      />
    </div>
  )
}

function HostThumb({ imageId, name }: { imageId: string; name: string }) {
  const { url } = useImageUrl(imageId)
  return (
    <div className="flex items-center gap-3">
      {url ? <img src={url} alt={name} className="h-20 w-20 object-contain" /> : null}
      <p className="text-xl font-bold">{name}</p>
    </div>
  )
}

function phaseLabel(phase: string): string {
  const map: Record<string, string> = {
    idle: '대기',
    ready: '준비',
    countdown: '카운트다운',
    playing: '출제 중',
    paused: '일시정지',
    result: '결과 표시',
    roundSuccess: '라운드 성공',
    roundFail: '라운드 실패',
    finished: '종료',
  }
  return map[phase] ?? phase
}
