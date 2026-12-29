import type { GameSettings, MusicAudienceView, MusicGameState, MusicTrack, Team } from '../types'
import { getWinners, rankTeams } from './gameLogic'
import { getRevealElapsedMs } from './photoReveal'
import { getMusicSpeedStage, speedForStage, speedsForOrder } from './musicSpeed'
import { getRemainingMs } from './time'

export function buildMusicAudienceView(options: {
  game: MusicGameState
  teams: Team[]
  tracks: MusicTrack[]
  settings: GameSettings
  remainingMs?: number
  speedElapsedMs?: number
}): MusicAudienceView {
  const { game, teams, tracks, settings } = options
  const team = teams[game.currentTeamIndex]
  const track = tracks.find((item) => item.id === game.queue[game.queueIndex])
  const remainingMs =
    options.remainingMs ??
    getRemainingMs({
      durationMs: game.timerDurationMs,
      startedAt: game.timerStartedAt,
      accumulatedMs: game.timerAccumulatedMs,
      running: game.phase === 'playing',
    })
  const speedElapsedMs =
    options.speedElapsedMs ??
    getRevealElapsedMs({
      startedAt: game.speedStartedAt,
      accumulatedMs: game.speedAccumulatedMs,
      running: game.phase === 'playing',
    })
  const speedStage = getMusicSpeedStage({
    auto: settings.musicSpeedAuto,
    elapsedMs: speedElapsedMs,
    durationMs: Math.max(1000, settings.musicTimePerQuestion * 1000),
    manualStage: game.speedStage,
    revealed: game.revealed || game.speedStage >= 99,
  })
  const ranked = rankTeams(teams)
  const winners = game.phase === 'finished' ? getWinners(ranked).map((item) => item.name) : []
  const showTitle = Boolean(game.revealed && track && (game.phase === 'result' || game.phase === 'paused' || game.phase === 'playing'))
  const playing = game.phase === 'playing'
  const revealing = game.phase === 'result' && game.revealed

  return {
    sessionId: game.sessionId,
    phase: game.phase,
    partyTitle: settings.partyTitle,
    teamName: team?.name ?? '',
    teamColor: team?.color ?? '#d4af37',
    teamScore: team?.score ?? 0,
    questionNumber: game.totalQuestionsAsked + (playing || game.phase === 'countdown' || game.phase === 'paused' ? 1 : 0) || 1,
    totalQuestions: game.queue.length,
    remainingMs,
    timerDurationMs: game.timerDurationMs,
    timerStartedAt: game.timerStartedAt,
    timerAccumulatedMs: game.timerAccumulatedMs,
    timerRunning: playing,
    streak: team?.streak ?? 0,
    lastResult: game.phase === 'result' ? game.lastResult : null,
    revealedTitle: showTitle ? track?.title ?? null : null,
    revealedArtist: showTitle ? track?.artist || null : null,
    countdownValue: game.countdownValue,
    showScoreboard: game.showScoreboard,
    teams: teams.map((item) => ({ id: item.id, name: item.name, color: item.color, score: item.score })),
    winnerNames: winners,
    speeds: speedsForOrder(settings.musicSpeedOrder),
    speedStage,
    speedStartedAt: game.speedStartedAt,
    speedAccumulatedMs: game.speedAccumulatedMs,
    speedRunning: playing,
    speedDurationMs: Math.max(1000, settings.musicTimePerQuestion * 1000),
    speedAuto: settings.musicSpeedAuto,
    audioId: game.phase === 'countdown' || game.phase === 'ready' || game.phase === 'idle' ? null : track?.audioId ?? null,
    startSec: track?.startSec ?? 0,
    musicOutput: settings.musicOutput,
    musicVolume: settings.musicVolume,
    playbackRate: revealing ? 1 : speedForStage(speedStage, settings.musicSpeedOrder),
    audioError: game.audioError,
  }
}
