import type { GameSettings, MusicGameState, MusicTrack, Team } from '../types'
import { applyJudgement, canPass, nextTeamIndex } from '../utils/gameLogic'
import { buildMusicQueue } from '../utils/musicLogic'
import { createId } from '../utils/id'
import { createIdleMusicState, resetTeamStats } from './defaults'

export interface MusicSnapshot {
  game: MusicGameState
  teams: Team[]
}

function cloneSnapshot(snapshot: MusicSnapshot): MusicSnapshot {
  return {
    game: { ...snapshot.game, passesUsed: { ...snapshot.game.passesUsed }, history: [...snapshot.game.history] },
    teams: snapshot.teams.map((team) => ({ ...team })),
  }
}

function currentTrackId(game: MusicGameState): string | null {
  return game.queue[game.queueIndex] ?? null
}

function pauseClock(game: MusicGameState, now: number): MusicGameState {
  const next = { ...game }
  if (next.timerStartedAt != null) {
    next.timerAccumulatedMs += now - next.timerStartedAt
    next.timerStartedAt = null
  }
  if (next.speedStartedAt != null) {
    next.speedAccumulatedMs += now - next.speedStartedAt
    next.speedStartedAt = null
  }
  return next
}

function allowedIndexes(game: MusicGameState, teams: Team[]): number[] | undefined {
  if (!game.isTiebreaker || game.tiebreakerTeamIds.length === 0) return undefined
  return teams
    .map((team, index) => (game.tiebreakerTeamIds.includes(team.id) ? index : -1))
    .filter((index) => index >= 0)
}

export function prepareMusicGame(
  tracks: MusicTrack[],
  teams: Team[],
  settings: GameSettings,
  options?: { tiebreakerTeamIds?: string[] },
): MusicSnapshot {
  const resetTeams = teams.map(resetTeamStats)
  const activeCount = options?.tiebreakerTeamIds?.length || resetTeams.length
  const queue = buildMusicQueue(tracks, settings, Math.max(1, activeCount))
  const firstTeamIndex =
    options?.tiebreakerTeamIds && options.tiebreakerTeamIds.length > 0
      ? Math.max(0, resetTeams.findIndex((team) => team.id === options.tiebreakerTeamIds?.[0]))
      : 0

  const game: MusicGameState = {
    ...createIdleMusicState(),
    sessionId: createId(),
    phase: 'ready',
    currentTeamIndex: firstTeamIndex,
    queue,
    timerDurationMs: settings.musicTimePerQuestion * 1000,
    startedAt: Date.now(),
    isTiebreaker: Boolean(options?.tiebreakerTeamIds?.length),
    tiebreakerTeamIds: options?.tiebreakerTeamIds ?? [],
  }
  return { game, teams: resetTeams }
}

export function startMusicCountdown(snapshot: MusicSnapshot): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  if (!['ready', 'result'].includes(next.game.phase)) return snapshot
  if (!currentTrackId(next.game)) {
    next.game.phase = 'finished'
    next.game.finishedAt = Date.now()
    return next
  }
  next.game.phase = 'countdown'
  next.game.countdownValue = 3
  next.game.lastResult = null
  next.game.revealed = false
  next.game.scoreLocked = false
  next.game.audioError = false
  next.game.showScoreboard = false
  next.game.timerAccumulatedMs = 0
  next.game.timerStartedAt = null
  next.game.speedStage = 0
  next.game.speedAccumulatedMs = 0
  next.game.speedStartedAt = null
  return next
}

export function tickMusicCountdown(snapshot: MusicSnapshot): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'countdown') return snapshot
  if (next.game.countdownValue > 1) {
    next.game.countdownValue -= 1
    return next
  }
  return beginMusic(next, Date.now())
}

export function beginMusic(snapshot: MusicSnapshot, now: number, settings?: GameSettings): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  next.game.phase = 'playing'
  next.game.countdownValue = 0
  next.game.revealed = false
  next.game.lastResult = null
  next.game.scoreLocked = false
  next.game.expireLocked = false
  next.game.timerDurationMs = (settings?.musicTimePerQuestion ?? next.game.timerDurationMs / 1000) * 1000
  next.game.timerAccumulatedMs = 0
  next.game.timerStartedAt = now
  next.game.speedStage = 0
  next.game.speedAccumulatedMs = 0
  next.game.speedStartedAt = now
  return next
}

export function pauseMusic(snapshot: MusicSnapshot, now = Date.now()): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'playing' && next.game.phase !== 'countdown') return snapshot
  next.game.previousPhase = next.game.phase
  next.game.phase = 'paused'
  next.game = pauseClock(next.game, now)
  return next
}

export function resumeMusic(snapshot: MusicSnapshot, now = Date.now()): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'paused') return snapshot
  const resumePhase = next.game.previousPhase === 'countdown' ? 'countdown' : 'playing'
  next.game.phase = resumePhase
  next.game.previousPhase = null
  if (resumePhase === 'playing') {
    next.game.timerStartedAt = now
    next.game.speedStartedAt = now
  }
  return next
}

export function toggleMusicPause(snapshot: MusicSnapshot, now = Date.now()): MusicSnapshot {
  if (snapshot.game.phase === 'paused') return resumeMusic(snapshot, now)
  if (snapshot.game.phase === 'playing' || snapshot.game.phase === 'countdown') return pauseMusic(snapshot, now)
  if (snapshot.game.phase === 'ready') return startMusicCountdown(snapshot)
  return snapshot
}

export function revealMusicAnswer(snapshot: MusicSnapshot): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  next.game.revealed = true
  next.game.speedStage = 99
  return next
}

export function advanceMusicSpeed(snapshot: MusicSnapshot, currentDisplayedStage = snapshot.game.speedStage): MusicSnapshot {
  if (snapshot.game.phase !== 'playing' && snapshot.game.phase !== 'paused') return snapshot
  const next = cloneSnapshot(snapshot)
  const base = Math.max(next.game.speedStage, currentDisplayedStage)
  next.game.speedStage = Math.min(3, base + 1)
  return next
}

export function judgeMusic(
  snapshot: MusicSnapshot,
  result: 'correct' | 'wrong' | 'pass' | 'timeout',
  settings: GameSettings,
  now = Date.now(),
): MusicSnapshot {
  if (snapshot.game.phase !== 'playing' || snapshot.game.scoreLocked) return snapshot
  const team = snapshot.teams[snapshot.game.currentTeamIndex]
  const trackId = currentTrackId(snapshot.game)
  if (!team || !trackId) return snapshot
  if (result === 'pass' && !canPass(snapshot.game, team.id, settings)) return snapshot

  const next = cloneSnapshot(snapshot)
  next.game = pauseClock(next.game, now)
  next.game.scoreLocked = true
  next.game.expireLocked = true
  next.game.lastResult = result
  next.game.revealed = result === 'pass' ? false : settings.revealAnswer
  if (result === 'correct' || result === 'timeout') next.game.revealed = settings.revealAnswer
  const applied = applyJudgement(next.teams[next.game.currentTeamIndex], result, settings)
  next.teams[next.game.currentTeamIndex] = applied.team
  if (result === 'pass') {
    next.game.passesUsed[team.id] = (next.game.passesUsed[team.id] ?? 0) + 1
  }
  next.game.history.push({
    personId: trackId,
    teamId: team.id,
    result,
    round: next.game.currentRound,
    questionNumber: next.game.totalQuestionsAsked + 1,
    answeredAt: now,
  })
  next.game.totalQuestionsAsked += 1
  next.game.phase = 'result'
  return next
}

export function restartMusicQuestion(snapshot: MusicSnapshot, settings: GameSettings): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  if (!['playing', 'paused', 'result', 'countdown'].includes(next.game.phase)) return snapshot
  if (next.game.phase === 'result' && next.game.history.length > 0) {
    const last = next.game.history[next.game.history.length - 1]
    const teamIndex = next.teams.findIndex((team) => team.id === last.teamId)
    if (teamIndex >= 0) {
      const team = { ...next.teams[teamIndex] }
      if (last.result === 'correct') {
        team.correct = Math.max(0, team.correct - 1)
        const bonus = team.streak >= 2 ? settings.streakBonus : 0
        team.score -= settings.correctScore + bonus
        team.streak = Math.max(0, team.streak - 1)
      } else if (last.result === 'wrong' || last.result === 'timeout') {
        team.wrong = Math.max(0, team.wrong - 1)
        team.score += Math.abs(settings.wrongPenalty)
      } else if (last.result === 'pass') {
        team.pass = Math.max(0, team.pass - 1)
        next.game.passesUsed[team.id] = Math.max(0, (next.game.passesUsed[team.id] ?? 1) - 1)
      }
      next.teams[teamIndex] = team
    }
    next.game.history.pop()
    next.game.totalQuestionsAsked = Math.max(0, next.game.totalQuestionsAsked - 1)
  }
  next.game.phase = 'countdown'
  next.game.countdownValue = 3
  next.game.lastResult = null
  next.game.revealed = false
  next.game.scoreLocked = false
  next.game.expireLocked = false
  next.game.audioError = false
  next.game.speedStage = 0
  next.game.speedAccumulatedMs = 0
  next.game.speedStartedAt = null
  next.game.timerAccumulatedMs = 0
  next.game.timerStartedAt = null
  next.game.timerDurationMs = settings.musicTimePerQuestion * 1000
  return next
}

export function advanceMusicQuestion(snapshot: MusicSnapshot, settings: GameSettings): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'result') return snapshot
  next.game.queueIndex += 1
  next.game.questionInRound += 1
  const allowed = allowedIndexes(next.game, next.teams)
  const activeCount = allowed?.length ?? next.teams.length
  const needed = settings.totalRounds * activeCount * settings.musicQuestionsPerRound
  if (next.game.totalQuestionsAsked >= needed || next.game.queueIndex >= next.game.queue.length) {
    next.game.phase = 'finished'
    next.game.finishedAt = Date.now()
    next.game.timerStartedAt = null
    next.game.speedStartedAt = null
    return next
  }
  next.game.currentTeamIndex = nextTeamIndex(next.game.currentTeamIndex, next.teams.length, allowed)
  next.game.phase = 'ready'
  next.game.lastResult = null
  next.game.revealed = false
  next.game.scoreLocked = false
  return startMusicCountdown(next)
}

export function markMusicError(snapshot: MusicSnapshot): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  next.game.audioError = true
  return next
}

export function skipBrokenTrack(snapshot: MusicSnapshot): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  if (!next.game.audioError) return snapshot
  next.game.queueIndex += 1
  next.game.audioError = false
  if (!currentTrackId(next.game)) {
    next.game.phase = 'finished'
    next.game.finishedAt = Date.now()
    return next
  }
  next.game.phase = 'ready'
  return next
}

export function selectMusicTeam(snapshot: MusicSnapshot, index: number): MusicSnapshot {
  if (index < 0 || index >= snapshot.teams.length) return snapshot
  if (snapshot.game.phase === 'playing' || snapshot.game.phase === 'countdown') return snapshot
  const next = cloneSnapshot(snapshot)
  next.game.currentTeamIndex = index
  return next
}

export function adjustMusicScore(snapshot: MusicSnapshot, teamId: string, delta: number): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  next.teams = next.teams.map((team) => (team.id === teamId ? { ...team, score: team.score + delta } : team))
  return next
}

export function toggleMusicScoreboard(snapshot: MusicSnapshot): MusicSnapshot {
  const next = cloneSnapshot(snapshot)
  next.game.showScoreboard = !next.game.showScoreboard
  if (next.game.showScoreboard && next.game.phase === 'playing') return pauseMusic(next)
  return next
}

export function restoreMusicPaused(snapshot: MusicSnapshot): MusicSnapshot {
  if (snapshot.game.phase === 'playing' || snapshot.game.phase === 'countdown') return pauseMusic(snapshot)
  return snapshot
}
