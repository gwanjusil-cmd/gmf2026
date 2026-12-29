import type { AudienceViewState, GameSettings, GameState, Person, Team } from '../types'
import { getWinners, rankTeams } from './gameLogic'
import { getRemainingMs } from './time'
import { currentPersonId } from './gameLogic'
import { getRevealElapsedMs, getRevealStage } from './photoReveal'

export function buildAudienceView(options: {
  game: GameState
  teams: Team[]
  persons: Person[]
  settings: GameSettings
  remainingMs?: number
  revealElapsedMs?: number
}): AudienceViewState {
  const { game, teams, persons, settings } = options
  const team = teams[game.currentTeamIndex]
  const personId = currentPersonId(game)
  const person = persons.find((item) => item.id === personId)
  const remainingMs =
    options.remainingMs ??
    getRemainingMs({
      durationMs: game.timerDurationMs,
      startedAt: game.timerStartedAt,
      accumulatedMs: game.timerAccumulatedMs,
      running: game.phase === 'playing',
    })

  const ranked = rankTeams(teams)
  const winners = game.phase === 'finished' ? getWinners(ranked).map((item) => item.name) : []
  const reveal =
    game.revealed && person && (game.phase === 'result' || game.phase === 'roundSuccess' || game.phase === 'roundFail' || game.phase === 'paused' || game.phase === 'playing')
  const fullyRevealed =
    Boolean(reveal) ||
    game.phase === 'result' ||
    game.phase === 'roundSuccess' ||
    game.phase === 'roundFail' ||
    (game.revealStage ?? 0) >= 99
  const revealElapsedMs =
    options.revealElapsedMs ??
    getRevealElapsedMs({
      startedAt: game.revealStartedAt ?? null,
      accumulatedMs: game.revealAccumulatedMs ?? 0,
      running: game.phase === 'playing',
    })
  const photoRevealStage = getRevealStage({
    mode: settings.photoRevealMode,
    stages: settings.photoRevealStages,
    auto: settings.photoRevealAuto,
    elapsedMs: revealElapsedMs,
    durationMs: Math.max(1000, settings.timePerQuestion * 1000),
    manualStage: game.revealStage ?? 0,
    fullyRevealed,
  })

  return {
    sessionId: game.sessionId,
    phase: game.phase,
    partyTitle: settings.partyTitle,
    partySubtitle: settings.partySubtitle,
    teamName: team?.name ?? '',
    teamColor: team?.color ?? '#d4af37',
    teamScore: team?.score ?? 0,
    questionNumber: game.totalQuestionsAsked + (game.phase === 'playing' || game.phase === 'countdown' || game.phase === 'paused' ? 1 : 0) || 1,
    totalQuestions: game.queue.length,
    remainingMs,
    timerDurationMs: game.timerDurationMs,
    timerStartedAt: game.timerStartedAt,
    timerAccumulatedMs: game.timerAccumulatedMs,
    timerRunning: game.phase === 'playing',
    imageId: game.phase === 'countdown' || game.phase === 'ready' || game.phase === 'idle' ? null : person?.imageId ?? null,
    streak: team?.streak ?? 0,
    lastResult:
      game.phase === 'result' || game.phase === 'roundSuccess' || game.phase === 'roundFail'
        ? game.lastResult
        : null,
    revealedName: reveal ? person.name : null,
    countdownValue: game.countdownValue,
    mode: game.mode,
    relayProgress: game.relayProgress,
    relayTarget: game.relayTarget,
    showScoreboard: game.showScoreboard,
    teams: teams.map((item) => ({ id: item.id, name: item.name, color: item.color, score: item.score })),
    imageError: game.imageError,
    winnerNames: winners,
    photoRevealMode: settings.photoRevealMode,
    photoRevealStages: settings.photoRevealStages,
    photoRevealStage,
    photoRevealFully: fullyRevealed || settings.photoRevealMode === 'off',
    revealStartedAt: game.revealStartedAt ?? null,
    revealAccumulatedMs: game.revealAccumulatedMs ?? 0,
    revealRunning: game.phase === 'playing',
    revealDurationMs: Math.max(1000, settings.timePerQuestion * 1000),
    photoRevealAuto: settings.photoRevealAuto,
  }
}
