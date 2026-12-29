import type { GameSettings, Team, TmiGameState, TmiStory } from '../types'
import { buildTmiQueue } from '../utils/tmiLogic'
import { createId } from '../utils/id'
import { createIdleTmiState } from './defaults'

export interface TmiSnapshot {
  game: TmiGameState
  teams: Team[]
}

function cloneSnapshot(snapshot: TmiSnapshot): TmiSnapshot {
  return {
    game: { ...snapshot.game, queue: [...snapshot.game.queue] },
    teams: snapshot.teams.map((team) => ({ ...team })),
  }
}

function currentStoryId(game: TmiGameState): string | null {
  return game.queue[game.queueIndex] ?? null
}

export function prepareTmiGame(stories: TmiStory[], teams: Team[], settings: GameSettings): TmiSnapshot {
  const queue = buildTmiQueue(stories, settings)
  const game: TmiGameState = {
    ...createIdleTmiState(),
    sessionId: createId(),
    phase: 'ready',
    queue,
    startedAt: Date.now(),
  }
  return { game, teams: teams.map((team) => ({ ...team })) }
}

export function startTmiCountdown(snapshot: TmiSnapshot): TmiSnapshot {
  const next = cloneSnapshot(snapshot)
  if (!['ready', 'result'].includes(next.game.phase)) return snapshot
  if (!currentStoryId(next.game)) {
    next.game.phase = 'finished'
    next.game.finishedAt = Date.now()
    return next
  }
  next.game.phase = 'countdown'
  next.game.countdownValue = 3
  next.game.revealed = false
  next.game.showScoreboard = false
  return next
}

export function tickTmiCountdown(snapshot: TmiSnapshot): TmiSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'countdown') return snapshot
  if (next.game.countdownValue > 1) {
    next.game.countdownValue -= 1
    return next
  }
  return beginTmi(next)
}

export function beginTmi(snapshot: TmiSnapshot): TmiSnapshot {
  const next = cloneSnapshot(snapshot)
  next.game.phase = 'playing'
  next.game.countdownValue = 0
  next.game.revealed = false
  return next
}

export function pauseTmi(snapshot: TmiSnapshot): TmiSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'playing' && next.game.phase !== 'countdown') return snapshot
  next.game.previousPhase = next.game.phase
  next.game.phase = 'paused'
  return next
}

export function resumeTmi(snapshot: TmiSnapshot): TmiSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'paused') return snapshot
  next.game.phase = next.game.previousPhase === 'countdown' ? 'countdown' : 'playing'
  next.game.previousPhase = null
  return next
}

export function toggleTmiPause(snapshot: TmiSnapshot): TmiSnapshot {
  if (snapshot.game.phase === 'paused') return resumeTmi(snapshot)
  if (snapshot.game.phase === 'playing' || snapshot.game.phase === 'countdown') return pauseTmi(snapshot)
  if (snapshot.game.phase === 'ready') return startTmiCountdown(snapshot)
  return snapshot
}

export function revealTmiAuthor(snapshot: TmiSnapshot): TmiSnapshot {
  if (!['playing', 'paused', 'result'].includes(snapshot.game.phase)) return snapshot
  const next = cloneSnapshot(snapshot)
  next.game.revealed = true
  next.game.phase = 'result'
  next.game.totalAsked = Math.max(next.game.totalAsked, next.game.queueIndex + 1)
  return next
}

export function advanceTmiQuestion(snapshot: TmiSnapshot): TmiSnapshot {
  const next = cloneSnapshot(snapshot)
  if (next.game.phase !== 'result' && !(next.game.phase === 'paused' && next.game.revealed)) return snapshot
  next.game.queueIndex += 1
  if (next.game.queueIndex >= next.game.queue.length) {
    next.game.phase = 'finished'
    next.game.finishedAt = Date.now()
    next.game.revealed = false
    return next
  }
  next.game.phase = 'ready'
  next.game.revealed = false
  return startTmiCountdown(next)
}

export function restartTmiQuestion(snapshot: TmiSnapshot): TmiSnapshot {
  const next = cloneSnapshot(snapshot)
  if (!['playing', 'paused', 'result', 'countdown'].includes(next.game.phase)) return snapshot
  next.game.phase = 'countdown'
  next.game.countdownValue = 3
  next.game.revealed = false
  next.game.previousPhase = null
  return next
}

export function adjustTmiScore(snapshot: TmiSnapshot, teamId: string, delta: number): TmiSnapshot {
  const next = cloneSnapshot(snapshot)
  next.teams = next.teams.map((team) => (team.id === teamId ? { ...team, score: team.score + delta } : team))
  return next
}

export function toggleTmiScoreboard(snapshot: TmiSnapshot): TmiSnapshot {
  const next = cloneSnapshot(snapshot)
  next.game.showScoreboard = !next.game.showScoreboard
  if (next.game.showScoreboard && (next.game.phase === 'playing' || next.game.phase === 'countdown')) {
    return pauseTmi(next)
  }
  return next
}

export function restoreTmiPaused(snapshot: TmiSnapshot): TmiSnapshot {
  if (snapshot.game.phase === 'playing' || snapshot.game.phase === 'countdown') return pauseTmi(snapshot)
  return snapshot
}

export function resetTmiGame(): TmiSnapshot['game'] {
  return createIdleTmiState()
}
