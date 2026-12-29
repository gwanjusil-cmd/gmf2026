import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAppData } from '../store/AppContext'
import {
  adjustScore,
  advanceRevealStage,
  advanceAfterResult,
  beginPlaying,
  finishSpeedTurn,
  judge,
  markImageError,
  pauseGame,
  prepareGame,
  restartQuestion,
  restorePaused,
  revealAnswer,
  selectTeam,
  skipBrokenQuestion,
  startCountdown,
  tickCountdown,
  togglePause,
  toggleScoreboard,
  type EngineSnapshot,
} from '../store/gameEngine'
import { createIdleGameState } from '../store/defaults'
import { getRevealElapsedMs, getRevealStage } from '../utils/photoReveal'
import { playSound, setBgmVolume, startBgm, stopBgm, unlockAudio } from '../services/audio'
import { createChannel, postHostState } from '../services/broadcast'
import { preloadImages } from '../services/imageCache'
import { buildAudienceView } from '../utils/audienceView'
import { buildGameResult, currentPersonId, getQuestionShortage, questionsNeededMessage } from '../utils/gameLogic'
import { getRemainingMs } from '../utils/time'
import { useAccurateTimer } from './useAccurateTimer'

export function useGameSession() {
  const app = useAppData()
  const [snapshot, setSnapshot] = useState<EngineSnapshot>(() => ({
    game: app.game ?? createIdleGameState(),
    teams: app.teams,
  }))
  const [warning, setWarning] = useState('')
  const channelRef = useRef<BroadcastChannel | null>(null)
  const expireLock = useRef(false)
  const countdownLock = useRef(false)
  const autoNextTimer = useRef<number | null>(null)
  const snapshotRef = useRef(snapshot)
  snapshotRef.current = snapshot

  const remainingMs = useAccurateTimer({
    durationMs: snapshot.game.timerDurationMs,
    startedAt: snapshot.game.timerStartedAt,
    accumulatedMs: snapshot.game.timerAccumulatedMs,
    running: snapshot.game.phase === 'playing',
  })
  const revealElapsedMs = getRevealElapsedMs({
    startedAt: snapshot.game.revealStartedAt ?? null,
    accumulatedMs: snapshot.game.revealAccumulatedMs ?? 0,
    running: snapshot.game.phase === 'playing',
  })

  const persist = useCallback(
    async (next: EngineSnapshot) => {
      setSnapshot(next)
      await app.saveGame(next.game.phase === 'idle' ? null : next.game)
      await app.saveTeams(next.teams)
    },
    [app],
  )

  useEffect(() => {
    if (!app.ready) return
    if (app.game && app.game.phase !== 'idle') {
      const restored = restorePaused({
        game: { ...createIdleGameState(), ...app.game },
        teams: app.teams,
      })
      setSnapshot(restored)
    } else {
      setSnapshot({ game: createIdleGameState(), teams: app.teams })
    }
  }, [app.ready])

  useEffect(() => {
    const channel = createChannel()
    channelRef.current = channel
    channel.onmessage = (event) => {
      if (event.data?.type === 'AUDIENCE_HELLO') {
        const view = buildAudienceView({
          game: snapshotRef.current.game,
          teams: snapshotRef.current.teams,
          persons: app.persons,
          settings: app.settings,
        })
        postHostState(channel, view)
      }
    }
    return () => {
      channel.postMessage({ type: 'HOST_CLOSED' })
      channel.close()
    }
  }, [app.persons, app.settings])

  useEffect(() => {
    const channel = channelRef.current
    if (!channel) return
    const view = buildAudienceView({
      game: snapshot.game,
      teams: snapshot.teams,
      persons: app.persons,
      settings: app.settings,
      remainingMs,
    })
    postHostState(channel, view)
  }, [snapshot, app.persons, app.settings])

  useEffect(() => {
    const ids = snapshot.game.queue
      .slice(snapshot.game.queueIndex, snapshot.game.queueIndex + 3)
      .map((personId) => app.persons.find((person) => person.id === personId)?.imageId)
      .filter((id): id is string => Boolean(id))
    void preloadImages(ids)
  }, [snapshot.game.queue, snapshot.game.queueIndex, app.persons])

  useEffect(() => {
    if (!app.settings.bgmEnabled || snapshot.game.phase === 'idle' || snapshot.game.phase === 'finished') {
      stopBgm()
      return
    }
    startBgm(app.settings.soundVolume)
    setBgmVolume(app.settings.soundVolume)
    return () => stopBgm()
  }, [app.settings.bgmEnabled, app.settings.soundVolume, snapshot.game.phase])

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
      const next = tickCountdown(snapshotRef.current)
      if (next.game.phase === 'playing') {
        const started = beginPlaying(next, Date.now(), app.settings)
        void persist(started)
      } else {
        void persist(next)
      }
      countdownLock.current = false
    }, 800)
    return () => window.clearTimeout(timer)
  }, [snapshot.game.phase, snapshot.game.countdownValue, persist, sound, app.settings])

  useEffect(() => {
    if (snapshot.game.phase !== 'playing') {
      expireLock.current = false
      return
    }
    if (!snapshot.game.timerStartedAt || remainingMs > 0 || expireLock.current || snapshot.game.expireLocked) return
    expireLock.current = true
    if (snapshot.game.mode === 'speed') {
      sound('timeout')
      void persist(finishSpeedTurn(snapshotRef.current, app.settings))
    } else {
      sound('timeout')
      void persist(judge(snapshotRef.current, 'timeout', app.settings))
    }
  }, [remainingMs, snapshot.game.phase, snapshot.game.expireLocked, snapshot.game.mode, persist, sound, app.settings])

  useEffect(() => {
    if (autoNextTimer.current) {
      window.clearTimeout(autoNextTimer.current)
      autoNextTimer.current = null
    }
    const phase = snapshot.game.phase
    const shouldAuto =
      app.settings.autoNext &&
      (phase === 'result' || phase === 'roundSuccess' || phase === 'roundFail') &&
      snapshot.game.mode !== 'speed'
    const speedAuto = snapshot.game.mode === 'speed' && phase === 'result' && snapshot.game.lastResult !== 'timeout'
    if (!shouldAuto && !speedAuto) return
    const delay = snapshot.game.mode === 'speed' ? 350 : app.settings.autoNextDelay * 1000
    autoNextTimer.current = window.setTimeout(() => {
      void persist(advanceAfterResult(snapshotRef.current, app.settings))
    }, delay)
    return () => {
      if (autoNextTimer.current) window.clearTimeout(autoNextTimer.current)
    }
  }, [snapshot.game.phase, snapshot.game.lastResult, snapshot.game.mode, app.settings, persist])

  useEffect(() => {
    if (snapshot.game.phase !== 'finished') return
    const already = app.results.some((result) => result.id === snapshot.game.sessionId)
    if (already) return
    const result = buildGameResult(snapshot.teams, snapshot.game, app.settings)
    void app.saveResult(result)
  }, [snapshot.game.phase, snapshot.game.sessionId, snapshot.teams, app])

  const startGame = useCallback(
    async (tiebreakerTeamIds?: string[]) => {
      await unlockAudio()
      const shortage = getQuestionShortage(app.persons, app.settings, app.teams.length)
      const message = questionsNeededMessage(shortage.shortage, shortage.eligible, shortage.required)
      if (message) {
        setWarning(message)
        return false
      }
      if (app.teams.length < 1) {
        setWarning('팀을 최소 1개 등록해 주세요.')
        return false
      }
      setWarning('')
      const prepared = prepareGame(app.persons, app.teams, app.settings, { tiebreakerTeamIds })
      await persist(prepared)
      sound('start')
      return true
    },
    [app, persist, sound],
  )

  const view = useMemo(
    () =>
      buildAudienceView({
        game: snapshot.game,
        teams: snapshot.teams,
        persons: app.persons,
        settings: app.settings,
        remainingMs,
        revealElapsedMs,
      }),
    [snapshot, app.persons, app.settings, remainingMs, revealElapsedMs],
  )

  const currentPerson = app.persons.find((person) => person.id === currentPersonId(snapshot.game)) ?? null
  const nextPerson =
    app.persons.find((person) => person.id === snapshot.game.queue[snapshot.game.queueIndex + 1]) ?? null

  return {
    snapshot,
    view,
    remainingMs,
    warning,
    setWarning,
    currentPerson,
    nextPerson,
    startGame,
    startCountdown: () => persist(startCountdown(snapshotRef.current)),
    togglePause: () => persist(togglePause(snapshotRef.current)),
    pauseGame: () => persist(pauseGame(snapshotRef.current)),
    judgeCorrect: () => {
      const next = judge(snapshotRef.current, 'correct', app.settings)
      if (next !== snapshotRef.current) sound(next.game.phase === 'roundSuccess' ? 'success' : 'correct')
      return persist(next)
    },
    judgeWrong: () => {
      const next = judge(snapshotRef.current, 'wrong', app.settings)
      if (next !== snapshotRef.current) sound('wrong')
      return persist(next)
    },
    judgePass: () => {
      const next = judge(snapshotRef.current, 'pass', app.settings)
      if (next !== snapshotRef.current) sound('pass')
      return persist(next)
    },
    nextQuestion: () => persist(advanceAfterResult(snapshotRef.current, app.settings)),
    restartQuestion: () => persist(restartQuestion(snapshotRef.current, app.settings)),
    revealAnswer: () => persist(revealAnswer(snapshotRef.current)),
    advanceRevealStage: () => {
      const current = snapshotRef.current
      const displayed = getRevealStage({
        mode: app.settings.photoRevealMode,
        stages: app.settings.photoRevealStages,
        auto: app.settings.photoRevealAuto,
        elapsedMs: getRevealElapsedMs({
          startedAt: current.game.revealStartedAt ?? null,
          accumulatedMs: current.game.revealAccumulatedMs ?? 0,
          running: current.game.phase === 'playing',
        }),
        durationMs: Math.max(1000, app.settings.timePerQuestion * 1000),
        manualStage: current.game.revealStage ?? 0,
        fullyRevealed: current.game.revealed || (current.game.revealStage ?? 0) >= 99,
      })
      return persist(advanceRevealStage(current, app.settings.photoRevealStages, displayed))
    },
    selectTeam: (index: number) => persist(selectTeam(snapshotRef.current, index)),
    adjustScore: (teamId: string, delta: number) => persist(adjustScore(snapshotRef.current, teamId, delta)),
    toggleScoreboard: () => persist(toggleScoreboard(snapshotRef.current)),
    markImageError: () => persist(markImageError(snapshotRef.current)),
    skipBrokenQuestion: () => persist(skipBrokenQuestion(snapshotRef.current)),
    remainingLabel: getRemainingMs({
      durationMs: snapshot.game.timerDurationMs,
      startedAt: snapshot.game.timerStartedAt,
      accumulatedMs: snapshot.game.timerAccumulatedMs,
      running: snapshot.game.phase === 'playing',
    }),
  }
}
