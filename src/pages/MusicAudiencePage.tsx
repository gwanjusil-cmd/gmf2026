import { useEffect, useMemo, useState } from 'react'
import { MusicStage } from '../components/game/MusicStage'
import { useAccurateTimer } from '../hooks/useAccurateTimer'
import { useAudioUrl } from '../hooks/useAudioUrl'
import { useKeyboard } from '../hooks/useKeyboard'
import { useTrackPlayback } from '../hooks/useTrackPlayback'
import { createMusicChannel, readMusicAudience } from '../services/musicBroadcast'
import type { MusicAudienceView } from '../types'
import { toggleFullscreen } from '../utils/fullscreen'
import { getMusicSpeedStage } from '../utils/musicSpeed'
import { getRevealElapsedMs } from '../utils/photoReveal'

const EMPTY: MusicAudienceView = {
  sessionId: '',
  phase: 'idle',
  partyTitle: 'YEAR END PARTY',
  teamName: '',
  teamColor: '#d4af37',
  teamScore: 0,
  questionNumber: 1,
  totalQuestions: 0,
  remainingMs: 0,
  timerDurationMs: 16000,
  timerStartedAt: null,
  timerAccumulatedMs: 0,
  timerRunning: false,
  streak: 0,
  lastResult: null,
  revealedTitle: null,
  revealedArtist: null,
  countdownValue: 3,
  showScoreboard: false,
  teams: [],
  winnerNames: [],
  speeds: [2, 4, 8, 16],
  speedStage: 0,
  speedStartedAt: null,
  speedAccumulatedMs: 0,
  speedRunning: false,
  speedDurationMs: 16000,
  speedAuto: true,
  audioId: null,
  startSec: 0,
  musicOutput: 'host',
  musicVolume: 0.9,
  playbackRate: 2,
  audioError: false,
}

export function MusicAudiencePage() {
  const [view, setView] = useState<MusicAudienceView>(() => ({ ...EMPTY, ...(readMusicAudience() ?? {}) }))
  const remainingMs = useAccurateTimer({
    durationMs: view.timerDurationMs,
    startedAt: view.timerStartedAt,
    accumulatedMs: view.timerAccumulatedMs,
    running: view.timerRunning,
  })
  const speedElapsedMs = getRevealElapsedMs({
    startedAt: view.speedStartedAt,
    accumulatedMs: view.speedAccumulatedMs,
    running: view.speedRunning,
  })
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!view.speedRunning) return
    let frame = 0
    const loop = () => {
      setTick((value) => value + 1)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [view.speedRunning])

  const liveView = useMemo(() => {
    const speedStage = getMusicSpeedStage({
      auto: view.speedAuto,
      elapsedMs: speedElapsedMs,
      durationMs: view.speedDurationMs,
      manualStage: view.speedStage,
      revealed: Boolean(view.revealedTitle),
    })
    const revealing = view.phase === 'result' && Boolean(view.revealedTitle)
    return {
      ...view,
      remainingMs,
      speedStage,
      playbackRate: revealing ? 1 : (view.speeds[speedStage] ?? view.playbackRate),
    }
  }, [view, remainingMs, speedElapsedMs])

  const audio = useAudioUrl(liveView.audioId)
  const audiencePlays = liveView.musicOutput === 'audience'
  useTrackPlayback({
    enabled: audiencePlays && Boolean(audio.url) && (liveView.phase === 'playing' || (liveView.phase === 'result' && Boolean(liveView.revealedTitle))),
    paused: false,
    url: audio.url,
    rate: liveView.playbackRate,
    volume: liveView.musicVolume,
    startSec: liveView.startSec,
    loop: liveView.phase === 'playing',
  })

  useKeyboard((event) => {
    if (event.key === 'f' || event.key === 'F') void toggleFullscreen()
  })

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const channel = createMusicChannel()
    channel.postMessage({ type: 'AUDIENCE_HELLO' })
    channel.onmessage = (event) => {
      if (event.data?.type === 'HOST_STATE') setView(event.data.payload as MusicAudienceView)
    }
    const retry = window.setInterval(() => channel.postMessage({ type: 'AUDIENCE_HELLO' }), 1500)
    return () => {
      window.clearInterval(retry)
      channel.close()
    }
  }, [])

  return (
    <div className="h-screen w-screen overflow-hidden">
      <MusicStage view={liveView} />
    </div>
  )
}
