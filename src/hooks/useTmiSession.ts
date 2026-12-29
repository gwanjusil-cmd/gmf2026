import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAppData } from '../store/AppContext'
import { createIdleTmiState } from '../store/defaults'
import {
  adjustTmiScore,
  advanceTmiQuestion,
  beginTmi,
  pauseTmi,
  prepareTmiGame,
  restartTmiQuestion,
  restoreTmiPaused,
  revealTmiAuthor,
  startTmiCountdown,
  tickTmiCountdown,
  toggleTmiPause,
  toggleTmiScoreboard,
  type TmiSnapshot,
} from '../store/tmiEngine'
import { playSound, unlockAudio } from '../services/audio'
import { createTmiChannel, postTmiState } from '../services/tmiBroadcast'
import { buildTmiAudienceView } from '../utils/tmiAudienceView'
import { getTmiShortage, tmiShortageMessage } from '../utils/tmiLogic'

export function useTmiSession() {
  const app = useAppData()
  const [snapshot, setSnapshot] = useState<TmiSnapshot>(() => ({
    game: app.tmiGame ?? createIdleTmiState(),
    teams: app.teams,
  }))
  const [warning, setWarning] = useState('')
  const channelRef = useRef<BroadcastChannel | null>(null)
  const countdownLock = useRef(false)
  const snapshotRef = useRef(snapshot)
  snapshotRef.current = snapshot

  const persist = useCallback(
    async (next: TmiSnapshot) => {
      setSnapshot(next)
      await app.saveTmiGame(next.game.phase === 'idle' ? null : next.game)
      await app.saveTeams(next.teams)
    },
    [app],
  )

  useEffect(() => {
    if (!app.ready) return
    if (app.tmiGame && app.tmiGame.phase !== 'idle') {
      setSnapshot(
        restoreTmiPaused({
          game: { ...createIdleTmiState(), ...app.tmiGame },
          teams: app.teams,
        }),
      )
    } else {
      setSnapshot({ game: createIdleTmiState(), teams: app.teams })
    }
  }, [app.ready])

  const view = useMemo(
    () =>
      buildTmiAudienceView({
        game: snapshot.game,
        teams: snapshot.teams,
        stories: app.stories,
        settings: app.settings,
      }),
    [snapshot, app.stories, app.settings],
  )

  useEffect(() => {
    const channel = createTmiChannel()
    channelRef.current = channel
    channel.onmessage = (event) => {
      if (event.data?.type === 'AUDIENCE_HELLO') {
        postTmiState(
          channel,
          buildTmiAudienceView({
            game: snapshotRef.current.game,
            teams: snapshotRef.current.teams,
            stories: app.stories,
            settings: app.settings,
          }),
        )
      }
    }
    return () => {
      channel.postMessage({ type: 'HOST_CLOSED' })
      channel.close()
    }
  }, [app.stories, app.settings])

  useEffect(() => {
    const channel = channelRef.current
    if (!channel) return
    postTmiState(channel, view)
  }, [view])

  const sound = useCallback(
    (kind: Parameters<typeof playSound>[0]) => {
      if (!app.settings.soundEnabled) return
      playSound(kind, app.settings.soundVolume)
    },
    [app.settings.soundEnabled, app.settings.soundVolume],
  )

  useEffect(() => {
    if (snapshot.game.phase !== 'countdown') {
      countdownLock.current = false
      return
    }
    sound('countdown')
    const timer = window.setTimeout(() => {
      if (countdownLock.current) return
      countdownLock.current = true
      const next = tickTmiCountdown(snapshotRef.current)
      if (next.game.phase === 'playing') {
        void persist(beginTmi(next))
      } else {
        void persist(next)
      }
      countdownLock.current = false
    }, 800)
    return () => window.clearTimeout(timer)
  }, [snapshot.game.phase, snapshot.game.countdownValue, persist, sound])

  const startGame = useCallback(async () => {
    await unlockAudio()
    const shortage = getTmiShortage(app.stories)
    const message = tmiShortageMessage(shortage.eligible)
    if (message) {
      setWarning(message)
      return false
    }
    setWarning('')
    const prepared = prepareTmiGame(app.stories, app.teams, app.settings)
    await persist(prepared)
    sound('start')
    return true
  }, [app, persist, sound])

  const currentStory = app.stories.find((story) => story.id === snapshot.game.queue[snapshot.game.queueIndex]) ?? null
  const nextStory = app.stories.find((story) => story.id === snapshot.game.queue[snapshot.game.queueIndex + 1]) ?? null

  return {
    snapshot,
    view,
    warning,
    currentStory,
    nextStory,
    startGame,
    startCountdown: () => persist(startTmiCountdown(snapshotRef.current)),
    togglePause: () => persist(toggleTmiPause(snapshotRef.current)),
    pauseGame: () => persist(pauseTmi(snapshotRef.current)),
    nextQuestion: () => persist(advanceTmiQuestion(snapshotRef.current)),
    restartQuestion: () => persist(restartTmiQuestion(snapshotRef.current)),
    revealAuthor: () => persist(revealTmiAuthor(snapshotRef.current)),
    adjustScore: (teamId: string, delta: number) => persist(adjustTmiScore(snapshotRef.current, teamId, delta)),
    toggleScoreboard: () => persist(toggleTmiScoreboard(snapshotRef.current)),
    resetGame: () => persist({ game: createIdleTmiState(), teams: snapshotRef.current.teams }),
  }
}
