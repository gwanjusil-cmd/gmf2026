import type { GameSettings, GameState, Person, Team } from '../types'
import { createIdleGameState, resetTeamStats } from './defaults'
import {
  applyJudgement,
  buildQuestionQueue,
  canPass,
  currentPersonId,
  nextTeamIndex,
} from '../utils/gameLogic'
import { createId } from '../utils/id'

export interface EngineSnapshot {
  game: GameState
  teams: Team[]
}

function cloneSnapshot(snapshot: EngineSnapshot): EngineSnapshot {
  return {
    game: { ...snapshot.game, passesUsed: { ...snapshot.game.passesUsed }, history: [...snapshot.game.history] },
    teams: snapshot.teams.map((team) => ({ ...team })),
  }
}

function pauseTimer(game: GameState, now: number): GameState {
  if (game.timerStartedAt == null) return game
  return {
    ...game,
    timerAccumulatedMs: game.timerAccumulatedMs + (now - game.timerStartedAt),
    timerStartedAt: null,
  }
}

function startTimer(game: GameState, durationMs: number, now: number): GameState {
  return {
    ...game,
    timerDurationMs: durationMs,
    timerAccumulatedMs: 0,
    timerStartedAt: now,
    expireLocked: false,
  }
}

function pauseReveal(game: GameState, now: number): GameState {
  if (game.revealStartedAt == null) return game
  return {
    ...game,
    revealAccumulatedMs: game.revealAccumulatedMs + (now - game.revealStartedAt),
    revealStartedAt: null,
  }
}

function startReveal(game: GameState, now: number): GameState {
  return {
    ...game,
    revealStage: 0,
    revealAccumulatedMs: 0,
    revealStartedAt: now,
  }
}

function allowedTeamIndexes(game: GameState, teams: Team[]): number[] | undefined {
  if (!game.isTiebreaker || game.tiebreakerTeamIds.length === 0) return undefined
  return teams
    .map((team, index) => (game.tiebreakerTeamIds.includes(team.id) ? index : -1))
    .filter((index) => index >= 0)
}

function currentTeam(snapshot: EngineSnapshot): Team | undefined {
  return snapshot.teams[snapshot.game.currentTeamIndex]
}

export function prepareGame(
  persons: Person[],
  teams: Team[],
  settings: GameSettings,
  options?: { tiebreakerTeamIds?: string[] },
): EngineSnapshot {
  const resetTeams = teams.map(resetTeamStats)
  const activeCount = options?.tiebreakerTeamIds?.length || resetTeams.length
  const queue = buildQuestionQueue(persons, settings, Math.max(1, activeCount))
  const firstTeamIndex =
    options?.tiebreakerTeamIds && options.tiebreakerTeamIds.length > 0
      ? Math.max(
          0,
          resetTeams.findIndex((team) => team.id === options.tiebreakerTeamIds?.[0]),
        )
      : 0

  const game: GameState = {
    ...createIdleGameState(),
    sessionId: createId(),
    phase: 'ready',
    mode: settings.gameMode,
    currentTeamIndex: firstTeamIndex,
    queue,
    remainingPersonIds: queue,
    timerDurationMs:
      settings.gameMode === 'speed' ? settings.speedDuration * 1000 : settings.timePerQuestion * 1000,
    relayTarget: settings.relaySuccessCount,
    startedAt: Date.now(),
    isTiebreaker: Boolean(options?.tiebreakerTeamIds?.length),
    tiebreakerTeamIds: options?.tiebreakerTeamIds ?? [],
  }

  return { game, teams: resetTeams }
}

export function startCountdown(snapshot: EngineSnapshot): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  if (!['ready', 'result', 'roundSuccess', 'roundFail'].includes(next.game.phase) && next.game.phase !== 'paused') {
    if (next.game.phase !== 'ready') return snapshot
  }
  if (next.game.phase === 'paused') return snapshot
  if (!currentPersonId(next.game) && next.game.phase !== 'ready') {
    next.game.phase = 'finished'
    next.game.finishedAt = Date.now()
    return next
  }
  next.game.phase = 'countdown'
  next.game.countdownValue = 3
  next.game.lastResult = null
  next.game.revealed = false
  next.game.scoreLocked = false
  next.game.imageError = false
  next.game.showScoreboard = false
  if (next.game.mode !== 'speed' || next.game.timerAccumulatedMs === 0) {
    next.game.timerAccumulatedMs = 0
    next.game.timerStartedAt = null
  }
  return next
}

export function tickCountdown(snapshot: EngineSnapshot): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'countdown') return snapshot
  if (next.game.countdownValue > 1) {
    next.game.countdownValue -= 1
    return next
  }
  return beginPlaying(next, Date.now())
}

export function beginPlaying(snapshot: EngineSnapshot, now: number, settings?: GameSettings): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  const duration =
    next.game.mode === 'speed'
      ? next.game.timerDurationMs || (settings?.speedDuration ?? 60) * 1000
      : (settings?.timePerQuestion ?? next.game.timerDurationMs / 1000) * 1000

  next.game.phase = 'playing'
  next.game.countdownValue = 0
  next.game.revealed = false
  next.game.lastResult = null
  next.game.scoreLocked = false
  next.game.showScoreboard = false
  next.game = startReveal(next.game, now)

  if (next.game.mode === 'speed' && next.game.timerStartedAt != null) {
    return next
  }
  if (next.game.mode === 'speed' && next.game.timerAccumulatedMs > 0 && next.game.timerStartedAt == null) {
    next.game.timerStartedAt = now
    next.game.expireLocked = false
    return next
  }

  next.game = startTimer(next.game, duration, now)
  return next
}

export function pauseGame(snapshot: EngineSnapshot, now = Date.now()): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'playing' && next.game.phase !== 'countdown') return snapshot
  next.game.previousPhase = next.game.phase
  next.game.phase = 'paused'
  next.game = pauseTimer(next.game, now)
  next.game = pauseReveal(next.game, now)
  return next
}

export function resumeGame(snapshot: EngineSnapshot, now = Date.now()): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'paused') return snapshot
  const resumePhase = next.game.previousPhase === 'countdown' ? 'countdown' : 'playing'
  next.game.phase = resumePhase
  next.game.previousPhase = null
  if (resumePhase === 'playing') {
    next.game.timerStartedAt = now
    next.game.revealStartedAt = now
  }
  return next
}

export function togglePause(snapshot: EngineSnapshot, now = Date.now()): EngineSnapshot {
  if (snapshot.game.phase === 'paused') return resumeGame(snapshot, now)
  if (snapshot.game.phase === 'playing' || snapshot.game.phase === 'countdown') {
    return pauseGame(snapshot, now)
  }
  if (snapshot.game.phase === 'ready') return startCountdown(snapshot)
  return snapshot
}

export function revealAnswer(snapshot: EngineSnapshot): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  next.game.revealed = true
  next.game.revealStage = 99
  return next
}

export function advanceRevealStage(
  snapshot: EngineSnapshot,
  stages: number,
  currentDisplayedStage = snapshot.game.revealStage ?? 0,
): EngineSnapshot {
  if (snapshot.game.phase !== 'playing' && snapshot.game.phase !== 'paused') return snapshot
  const next = cloneSnapshot(snapshot)
  const maxStage = Math.max(0, stages - 1)
  const base = Math.max(next.game.revealStage ?? 0, currentDisplayedStage)
  next.game.revealStage = Math.min(maxStage, base + 1)
  return next
}

export function judge(
  snapshot: EngineSnapshot,
  result: 'correct' | 'wrong' | 'pass' | 'timeout',
  settings: GameSettings,
  now = Date.now(),
): EngineSnapshot {
  if (snapshot.game.phase !== 'playing' || snapshot.game.scoreLocked) return snapshot
  const team = currentTeam(snapshot)
  const personId = currentPersonId(snapshot.game)
  if (!team || !personId) return snapshot
  if (result === 'pass' && !canPass(snapshot.game, team.id, settings)) return snapshot

  const next = cloneSnapshot(snapshot)
  next.game = pauseTimer(next.game, now)
  next.game = pauseReveal(next.game, now)
  next.game.scoreLocked = true
  next.game.expireLocked = true
  next.game.lastResult = result
  next.game.revealed = settings.revealAnswer || result !== 'pass'
  if (result === 'pass') next.game.revealed = false

  const teamIndex = next.game.currentTeamIndex
  const applied = applyJudgement(next.teams[teamIndex], result, settings)
  next.teams[teamIndex] = applied.team

  if (result === 'pass') {
    next.game.passesUsed[team.id] = (next.game.passesUsed[team.id] ?? 0) + 1
  }

  next.game.history.push({
    personId,
    teamId: team.id,
    result,
    round: next.game.currentRound,
    questionNumber: next.game.totalQuestionsAsked + 1,
    answeredAt: now,
  })
  next.game.totalQuestionsAsked += 1
  next.game.usedPersonIds = [...next.game.usedPersonIds, personId]
  next.game.remainingPersonIds = next.game.queue.slice(next.game.queueIndex + 1)

  if (next.game.mode === 'relay') {
    if (result === 'correct') {
      next.game.relayProgress += 1
      if (next.game.relayProgress >= next.game.relayTarget) {
        next.game.phase = 'roundSuccess'
        return next
      }
    } else if (result === 'wrong' || result === 'timeout') {
      next.game.relayProgress = 0
      next.game.phase = 'roundFail'
      return next
    }
  }

  next.game.phase = 'result'
  return next
}

export function markImageError(snapshot: EngineSnapshot): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  next.game.imageError = true
  return next
}

export function skipBrokenQuestion(snapshot: EngineSnapshot): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  if (!next.game.imageError) return snapshot
  next.game.queueIndex += 1
  next.game.imageError = false
  next.game.remainingPersonIds = next.game.queue.slice(next.game.queueIndex)
  if (!currentPersonId(next.game)) {
    next.game.phase = 'finished'
    next.game.finishedAt = Date.now()
    return next
  }
  next.game.phase = 'ready'
  return next
}

export function restartQuestion(snapshot: EngineSnapshot, settings: GameSettings): EngineSnapshot {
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
    next.game.usedPersonIds = next.game.usedPersonIds.slice(0, -1)
  }

  next.game.phase = 'countdown'
  next.game.countdownValue = 3
  next.game.lastResult = null
  next.game.revealed = false
  next.game.scoreLocked = false
  next.game.expireLocked = false
  next.game.imageError = false
  next.game.revealStage = 0
  next.game.revealAccumulatedMs = 0
  next.game.revealStartedAt = null
  if (next.game.mode !== 'speed') {
    next.game.timerAccumulatedMs = 0
    next.game.timerStartedAt = null
    next.game.timerDurationMs = settings.timePerQuestion * 1000
  } else {
    next.game.timerStartedAt = null
  }
  return next
}

export function advanceAfterResult(
  snapshot: EngineSnapshot,
  settings: GameSettings,
): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  if (!['result', 'roundSuccess', 'roundFail'].includes(next.game.phase)) return snapshot

  const teamCount = next.teams.length
  const allowed = allowedTeamIndexes(next.game, next.teams)
  const finishedQueue = next.game.queueIndex + 1 >= next.game.queue.length

  if (next.game.mode === 'speed') {
    next.game.queueIndex += 1
    if (finishedQueue) {
      return finishGame(next)
    }
    next.game.phase = 'playing'
    next.game.scoreLocked = false
    next.game.revealed = false
    next.game.lastResult = null
    next.game.questionInRound += 1
    next.game.remainingPersonIds = next.game.queue.slice(next.game.queueIndex)
    next.game = startReveal(next.game, Date.now())
    return next
  }

  next.game.queueIndex += 1
  next.game.questionInRound += 1
  next.game.remainingPersonIds = next.game.queue.slice(next.game.queueIndex)

  const activeTeamCount = allowed?.length ?? teamCount
  const queueEmpty = next.game.queueIndex >= next.game.queue.length

  if (next.game.mode === 'relay') {
    const relayDone = next.game.phase === 'roundSuccess' || next.game.phase === 'roundFail'
    if (relayDone) {
      next.game.relayProgress = 0
      const nextIndex = nextTeamIndex(next.game.currentTeamIndex, teamCount, allowed)
      const wrapped = allowed
        ? nextIndex === (allowed[0] ?? 0) && next.game.currentTeamIndex === (allowed[allowed.length - 1] ?? 0)
        : nextIndex === 0
      next.game.currentTeamIndex = nextIndex
      if (wrapped) {
        next.game.currentRound += 1
        next.game.questionInRound = 1
        next.game.passesUsed = {}
      }
      if (next.game.currentRound > settings.totalRounds || queueEmpty) {
        return finishGame(next)
      }
    }
    next.game.phase = 'ready'
    next.game.lastResult = null
    next.game.revealed = false
    next.game.scoreLocked = false
    return startCountdown(next)
  }

  const totalNeeded = settings.totalRounds * settings.questionsPerRound * activeTeamCount
  if (next.game.totalQuestionsAsked >= totalNeeded || queueEmpty) {
    return finishGame(next)
  }

  const nextIndex = nextTeamIndex(next.game.currentTeamIndex, teamCount, allowed)
  const wrapped = allowed
    ? next.game.currentTeamIndex === (allowed[allowed.length - 1] ?? 0)
    : next.game.currentTeamIndex === teamCount - 1
  next.game.currentTeamIndex = nextIndex
  if (wrapped && next.game.questionInRound > settings.questionsPerRound * activeTeamCount) {
    next.game.currentRound += 1
    next.game.questionInRound = 1
    next.game.passesUsed = {}
  }

  next.game.phase = 'ready'
  next.game.lastResult = null
  next.game.revealed = false
  next.game.scoreLocked = false
  return startCountdown(next)
}

export function finishSpeedTurn(
  snapshot: EngineSnapshot,
  settings: GameSettings,
  now = Date.now(),
): EngineSnapshot {
  if (snapshot.game.mode !== 'speed') return snapshot
  if (snapshot.game.expireLocked && snapshot.game.phase !== 'playing' && snapshot.game.phase !== 'paused') {
    // continue to next team even if currently showing a brief result
  }
  const next = cloneSnapshot(snapshot)
  next.game = pauseTimer(next.game, now)
  next.game = pauseReveal(next.game, now)
  next.game.expireLocked = true
  next.game.lastResult = 'timeout'
  next.game.phase = 'result'

  const allowed = allowedTeamIndexes(next.game, next.teams)
  const lastIndex = allowed ? (allowed[allowed.length - 1] ?? next.teams.length - 1) : next.teams.length - 1
  if (next.game.currentTeamIndex === lastIndex) {
    return finishGame(next)
  }

  next.game.currentTeamIndex = nextTeamIndex(next.game.currentTeamIndex, next.teams.length, allowed)
  next.game.timerAccumulatedMs = 0
  next.game.timerStartedAt = null
  next.game.timerDurationMs = settings.speedDuration * 1000
  next.game.phase = 'ready'
  next.game.scoreLocked = false
  next.game.revealed = false
  return startCountdown(next)
}

export function finishGame(snapshot: EngineSnapshot): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  next.game.phase = 'finished'
  next.game.finishedAt = Date.now()
  next.game.timerStartedAt = null
  next.game.showScoreboard = false
  return next
}

export function selectTeam(snapshot: EngineSnapshot, index: number): EngineSnapshot {
  if (index < 0 || index >= snapshot.teams.length) return snapshot
  if (['playing', 'countdown'].includes(snapshot.game.phase)) return snapshot
  const next = cloneSnapshot(snapshot)
  next.game.currentTeamIndex = index
  return next
}

export function adjustScore(snapshot: EngineSnapshot, teamId: string, delta: number): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  next.teams = next.teams.map((team) =>
    team.id === teamId ? { ...team, score: team.score + delta } : team,
  )
  return next
}

export function toggleScoreboard(snapshot: EngineSnapshot): EngineSnapshot {
  const next = cloneSnapshot(snapshot)
  next.game.showScoreboard = !next.game.showScoreboard
  if (next.game.showScoreboard && next.game.phase === 'playing') {
    return pauseGame(next)
  }
  return next
}

export function restorePaused(snapshot: EngineSnapshot): EngineSnapshot {
  if (snapshot.game.phase === 'playing' || snapshot.game.phase === 'countdown') {
    return pauseGame(snapshot)
  }
  return snapshot
}
