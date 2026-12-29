import { useEffect, useMemo, useState } from 'react'
import { StageView } from '../components/game/StageView'
import { useAccurateTimer } from '../hooks/useAccurateTimer'
import { useKeyboard } from '../hooks/useKeyboard'
import { toggleFullscreen } from '../utils/fullscreen'
import { createChannel, readAudienceState } from '../services/broadcast'
import type { AudienceViewState } from '../types'
import { getRevealElapsedMs, getRevealStage } from '../utils/photoReveal'

const EMPTY: AudienceViewState = {
  sessionId: '',
  phase: 'idle',
  partyTitle: 'YEAR END PARTY',
  partySubtitle: 'WHO IS THIS?',
  teamName: '',
  teamColor: '#d4af37',
  teamScore: 0,
  questionNumber: 1,
  totalQuestions: 0,
  remainingMs: 0,
  timerDurationMs: 3000,
  timerStartedAt: null,
  timerAccumulatedMs: 0,
  timerRunning: false,
  imageId: null,
  streak: 0,
  lastResult: null,
  revealedName: null,
  countdownValue: 3,
  mode: 'normal',
  relayProgress: 0,
  relayTarget: 4,
  showScoreboard: false,
  teams: [],
  imageError: false,
  winnerNames: [],
  photoRevealMode: 'mosaic',
  photoRevealStages: 4,
  photoRevealStage: 0,
  photoRevealFully: false,
  revealStartedAt: null,
  revealAccumulatedMs: 0,
  revealRunning: false,
  revealDurationMs: 3000,
  photoRevealAuto: true,
}

export function AudiencePage() {
  const [view, setView] = useState<AudienceViewState>(() => ({ ...EMPTY, ...(readAudienceState() ?? {}) }))
  const remainingMs = useAccurateTimer({
    durationMs: view.timerDurationMs,
    startedAt: view.timerStartedAt,
    accumulatedMs: view.timerAccumulatedMs,
    running: view.timerRunning,
  })
  const revealElapsedMs = getRevealElapsedMs({
    startedAt: view.revealStartedAt,
    accumulatedMs: view.revealAccumulatedMs,
    running: view.revealRunning,
  })
  const [, setRevealTick] = useState(0)
  useEffect(() => {
    if (!view.revealRunning) return
    let frame = 0
    const loop = () => {
      setRevealTick((value) => value + 1)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [view.revealRunning])
  const liveView = useMemo(() => {
    const photoRevealStage = getRevealStage({
      mode: view.photoRevealMode,
      stages: view.photoRevealStages,
      auto: view.photoRevealAuto,
      elapsedMs: revealElapsedMs,
      durationMs: view.revealDurationMs,
      manualStage: view.photoRevealStage,
      fullyRevealed: view.photoRevealFully,
    })
    return { ...view, remainingMs, photoRevealStage }
  }, [view, remainingMs, revealElapsedMs])

  useKeyboard((event) => {
    if (event.key === 'f' || event.key === 'F') {
      void toggleFullscreen()
    }
  })

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const channel = createChannel()
    channel.postMessage({ type: 'AUDIENCE_HELLO' })
    channel.onmessage = (event) => {
      if (event.data?.type === 'HOST_STATE') {
        setView(event.data.payload as AudienceViewState)
      }
    }
    const retry = window.setInterval(() => {
      channel.postMessage({ type: 'AUDIENCE_HELLO' })
    }, 1500)
    return () => {
      window.clearInterval(retry)
      channel.close()
    }
  }, [])

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageView view={liveView} />
    </div>
  )
}
