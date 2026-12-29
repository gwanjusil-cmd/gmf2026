import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAppData } from '../store/AppContext'
import { createIdleMusicState } from '../store/defaults'
import {
  adjustMusicScore,
  advanceMusicQuestion,
  advanceMusicSpeed,
  beginMusic,
  judgeMusic,
  markMusicError,
  pauseMusic,
  prepareMusicGame,
  restartMusicQuestion,
  restoreMusicPaused,
  revealMusicAnswer,
  selectMusicTeam,
  skipBrokenTrack,
  startMusicCountdown,
  tickMusicCountdown,
  toggleMusicPause,
  toggleMusicScoreboard,
  type MusicSnapshot,
} from '../store/musicEngine'
import { playSound, unlockAudio } from '../services/audio'
import { createMusicChannel, postMusicState } from '../services/musicBroadcast'
import { buildMusicAudienceView } from '../utils/musicAudienceView'
import { getMusicShortage, musicShortageMessage } from '../utils/musicLogic'
import { getMusicSpeedStage } from '../utils/musicSpeed'
import { getRevealElapsedMs } from '../utils/photoReveal'
import { getRemainingMs } from '../utils/time'
import { getWinners, rankTeams } from '../utils/gameLogic'
import { useAccurateTimer } from './useAccurateTimer'

export function useMusicSession() {
  const app = useAppData()
  const [snapshot, setSnapshot] = useState<MusicSnapshot>(() => ({
    game: app.musicGame ?? createIdleMusicState(),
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
  const speedElapsedMs = getRevealElapsedMs({
    startedAt: snapshot.game.speedStartedAt,
    accumulatedMs: snapshot.game.speedAccumulatedMs,
    running: snapshot.game.phase === 'playing',
  })

  const persist = useCallback(
    async (next: MusicSnapshot) => {
      setSnapshot(next)
      await app.saveMusicGame(next.game.phase === 'idle' ? null : next.game)
      await app.saveTeams(next.teams)
    },
    [app],
  )

  useEffect(() => {
    if (!app.ready) return
    if (app.musicGame && app.musicGame.phase !== 'idle') {
      setSnapshot(
        restoreMusicPaused({
          game: { ...createIdleMusicState(), ...app.musicGame },
          teams: app.teams,
        }),
      )
    } else {
      setSnapshot({ game: createIdleMusicState(), teams: app.teams })
    }
  }, [app.ready])

  const view = useMemo(
    () =>
      buildMusicAudienceView({
        game: snapshot.game,
        teams: snapshot.teams,
        tracks: app.tracks,
        settings: app.settings,
        remainingMs,
        speedElapsedMs,
      }),
    [snapshot, app.tracks, app.settings, remainingMs, speedElapsedMs],
  )

  useEffect(() => {
    const channel = createMusicChannel()
    channelRef.current = channel
    channel.onmessage = (event) => {
      if (event.data?.type === 'AUDIENCE_HELLO') {
        postMusicState(
          channel,
          buildMusicAudienceView({
            game: snapshotRef.current.game,
            teams: snapshotRef.current.teams,
            tracks: app.tracks,
            settings: app.settings,
          }),
        )
      }
    }
    return () => {
      channel.postMessage({ type: 'HOST_CLOSED' })
      channel.close()
    }
  }, [app.tracks, app.settings])

  useEffect(() => {
    const channel = channelRef.current
    if (!channel) return
    postMusicState(channel, view)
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
      const next = tickMusicCountdown(snapshotRef.current)
      if (next.game.phase === 'playing') {
        void persist(beginMusic(next, Date.now(), app.settings))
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
    sound('timeout')
    void persist(judgeMusic(snapshotRef.current, 'timeout', app.settings))
  }, [remainingMs, snapshot.game.phase, snapshot.game.expireLocked, persist, sound, app.settings])

  useEffect(() => {
    if (autoNextTimer.current) {
      window.clearTimeout(autoNextTimer.current)
      autoNextTimer.current = null
    }
    if (!app.settings.autoNext || snapshot.game.phase !== 'result') return
    autoNextTimer.current = window.setTimeout(() => {
      void persist(advanceMusicQuestion(snapshotRef.current, app.settings))
    }, app.settings.autoNextDelay * 1000)
    return () => {
      if (autoNextTimer.current) window.clearTimeout(autoNextTimer.current)
    }
  }, [snapshot.game.phase, app.settings, persist])

  useEffect(() => {
    if (snapshot.game.phase !== 'finished') return
    const already = app.results.some((result) => result.id === snapshot.game.sessionId)
    if (already) return
    const ranked = rankTeams(snapshot.teams)
    const winners = getWinners(ranked)
    void app.saveResult({
      id: snapshot.game.sessionId,
      playedAt: Date.now(),
      mode: 'normal',
      kind: 'music',
      winnerIds: winners.map((team) => team.id),
      isTie: winners.length > 1,
      teams: ranked,
      history: snapshot.game.history,
      settingsSnapshot: app.settings,
    })
  }, [snapshot.game.phase, snapshot.game.sessionId, snapshot.game.history, snapshot.teams, app])

  const startGame = useCallback(
    async (tiebreakerTeamIds?: string[]) => {
      await unlockAudio()
      const activeTeams = tiebreakerTeamIds?.length || app.teams.length
      const shortage = getMusicShortage(app.tracks, app.settings, Math.max(1, activeTeams))
      const message = musicShortageMessage(shortage.shortage, shortage.eligible, shortage.required)
      if (message) {
        setWarning(message)
        return false
      }
      if (app.teams.length < 1) {
        setWarning('팀을 최소 1개 등록해 주세요.')
        return false
      }
      setWarning('')
      const prepared = prepareMusicGame(app.tracks, app.teams, app.settings, { tiebreakerTeamIds })
      await persist(prepared)
      sound('start')
      return true
    },
    [app, persist, sound],
  )

  const currentTrack = app.tracks.find((track) => track.id === snapshot.game.queue[snapshot.game.queueIndex]) ?? null
  const nextTrack = app.tracks.find((track) => track.id === snapshot.game.queue[snapshot.game.queueIndex + 1]) ?? null

  return {
    snapshot,
    view,
    warning,
    currentTrack,
    nextTrack,
    startGame,
    startCountdown: () => persist(startMusicCountdown(snapshotRef.current)),
    togglePause: () => persist(toggleMusicPause(snapshotRef.current)),
    pauseGame: () => persist(pauseMusic(snapshotRef.current)),
    judgeCorrect: () => {
      const next = judgeMusic(snapshotRef.current, 'correct', app.settings)
      if (next !== snapshotRef.current) sound('correct')
      return persist(next)
    },
    judgeWrong: () => {
      const next = judgeMusic(snapshotRef.current, 'wrong', app.settings)
      if (next !== snapshotRef.current) sound('wrong')
      return persist(next)
    },
    judgePass: () => {
      const next = judgeMusic(snapshotRef.current, 'pass', app.settings)
      if (next !== snapshotRef.current) sound('pass')
      return persist(next)
    },
    nextQuestion: () => persist(advanceMusicQuestion(snapshotRef.current, app.settings)),
    restartQuestion: () => persist(restartMusicQuestion(snapshotRef.current, app.settings)),
    revealAnswer: () => persist(revealMusicAnswer(snapshotRef.current)),
    advanceSpeed: () => {
      const current = snapshotRef.current
      const displayed = getMusicSpeedStage({
        auto: app.settings.musicSpeedAuto,
        elapsedMs: getRevealElapsedMs({
          startedAt: current.game.speedStartedAt,
          accumulatedMs: current.game.speedAccumulatedMs,
          running: current.game.phase === 'playing',
        }),
        durationMs: Math.max(1000, app.settings.musicTimePerQuestion * 1000),
        manualStage: current.game.speedStage,
        revealed: current.game.revealed || current.game.speedStage >= 99,
      })
      return persist(advanceMusicSpeed(current, displayed))
    },
    selectTeam: (index: number) => persist(selectMusicTeam(snapshotRef.current, index)),
    adjustScore: (teamId: string, delta: number) => persist(adjustMusicScore(snapshotRef.current, teamId, delta)),
    toggleScoreboard: () => persist(toggleMusicScoreboard(snapshotRef.current)),
    markAudioError: () => persist(markMusicError(snapshotRef.current)),
    skipBrokenTrack: () => persist(skipBrokenTrack(snapshotRef.current)),
    remainingMs: getRemainingMs({
      durationMs: snapshot.game.timerDurationMs,
      startedAt: snapshot.game.timerStartedAt,
      accumulatedMs: snapshot.game.timerAccumulatedMs,
      running: snapshot.game.phase === 'playing',
    }),
  }
}
