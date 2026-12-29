import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MusicStage } from '../components/game/MusicStage'
import { Button } from '../components/ui/Button'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { Modal } from '../components/ui/Modal'
import { useAudioUrl } from '../hooks/useAudioUrl'
import { useKeyboard } from '../hooks/useKeyboard'
import { useMusicSession } from '../hooks/useMusicSession'
import { useTrackPlayback } from '../hooks/useTrackPlayback'
import { useAppData } from '../store/AppContext'
import { toggleFullscreen } from '../utils/fullscreen'
import { speedLabel } from '../utils/musicSpeed'

export function MusicGamePage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const app = useAppData()
  const session = useMusicSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const game = session.snapshot.game
  const audio = useAudioUrl(session.view.audioId)
  const hostPlays = app.settings.musicOutput === 'host'
  const playing = game.phase === 'playing'
  const revealing = game.phase === 'result' && game.revealed

  useTrackPlayback({
    enabled: hostPlays && Boolean(audio.url) && (playing || revealing),
    paused: false,
    url: audio.url,
    rate: session.view.playbackRate,
    volume: app.settings.musicVolume,
    startSec: session.view.startSec,
    loop: playing,
    onError: session.markAudioError,
  })

  useEffect(() => {
    if (audio.failed) void session.markAudioError()
    // 음원 로드 실패만 반영한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio.failed])

  useEffect(() => {
    if (game.phase === 'idle') {
      const tie = params.get('tie')
      void session.startGame(tie ? tie.split(',').filter(Boolean) : undefined)
    }
    // 음악 게임 화면 진입 시 한 번만 준비한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (game.phase === 'finished') navigate('/results')
  }, [game.phase, navigate])

  const onKey = useCallback(
    (event: KeyboardEvent) => {
      const key = event.key
      if (key === ' ' || key === 'Spacebar') {
        event.preventDefault()
        if (game.phase === 'ready') void session.startCountdown()
        else void session.togglePause()
      } else if (key === 'o' || key === 'O') void session.judgeCorrect()
      else if (key === 'x' || key === 'X') void session.judgeWrong()
      else if (key === 'p' || key === 'P') void session.judgePass()
      else if (key === 'Enter') void session.nextQuestion()
      else if (key === 'r' || key === 'R') void session.restartQuestion()
      else if (key === 'a' || key === 'A') void session.revealAnswer()
      else if (key === 'n' || key === 'N') void session.advanceSpeed()
      else if (key === 'f' || key === 'F') void toggleFullscreen()
      else if (key === 's' || key === 'S') void session.toggleScoreboard()
      else if (key === 'Escape') {
        if (game.phase === 'playing' || game.phase === 'countdown') void session.pauseGame()
        setMenuOpen(true)
      } else if (key >= '1' && key <= '9') void session.selectTeam(Number(key) - 1)
      else if (key === '0') void session.selectTeam(9)
    },
    [game.phase, session],
  )
  useKeyboard(onKey)

  const openAudience = () => {
    window.open(`${window.location.origin}${window.location.pathname}#/music-audience`, 'music-audience-screen', 'width=1920,height=1080')
  }

  return (
    <div className="grid h-screen grid-cols-[1fr_420px] bg-ink">
      <div className="relative h-screen overflow-hidden border-r border-gold/20">
        <MusicStage view={session.view} />
      </div>
      <aside className="flex h-screen flex-col gap-3 overflow-auto bg-panel p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gold">음악 사회자</h1>
          <Button variant="ghost" className="px-3 py-2 text-sm" onClick={() => navigate('/')}>
            메인
          </Button>
        </div>
        {session.warning ? <p className="rounded-xl bg-crimson/20 p-3 text-sm text-ivory">{session.warning}</p> : null}
        {game.audioError ? (
          <Button variant="danger" onClick={() => void session.skipBrokenTrack()}>
            음원 오류 · 다음 문제로
          </Button>
        ) : null}

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="text-sm text-muted">현재 정답</p>
          <p className="text-3xl font-black text-gold">{session.currentTrack?.title ?? '-'}</p>
          <p className="text-lg text-ivory">{session.currentTrack?.artist || '가수 미입력'}</p>
          <p className="text-sm text-muted">{session.currentTrack?.hint || '힌트 없음'}</p>
          <p className="mt-2 text-gold">현재 {speedLabel(session.view.playbackRate)}</p>
        </section>

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="mb-2 text-sm text-muted">다음 문제</p>
          <p className="text-xl font-bold">{session.nextTrack?.title ?? '없음'}</p>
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
          <Button variant="ghost" onClick={() => void session.advanceSpeed()}>
            다음 배속 (N)
          </Button>
          <Button variant="ghost" onClick={() => void session.restartQuestion()}>
            다시 시작 (R)
          </Button>
        </div>

        <section className="rounded-xl border border-gold/20 p-3">
          <p className="mb-2 text-sm text-muted">팀 점수 수동 변경</p>
          {session.snapshot.teams.map((team, index) => (
            <div key={team.id} className="mb-2 flex items-center justify-between gap-2">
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
