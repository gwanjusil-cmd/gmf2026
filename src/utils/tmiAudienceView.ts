import type { GameSettings, Team, TmiAudienceView, TmiGameState, TmiStory } from '../types'

export function buildTmiAudienceView(options: {
  game: TmiGameState
  teams: Team[]
  stories: TmiStory[]
  settings: GameSettings
}): TmiAudienceView {
  const { game, teams, stories, settings } = options
  const story = stories.find((item) => item.id === game.queue[game.queueIndex])
  const showingStory = game.phase === 'playing' || game.phase === 'paused' || game.phase === 'result'
  const showAuthor = Boolean(game.revealed && story && showingStory)

  return {
    sessionId: game.sessionId,
    phase: game.phase,
    partyTitle: settings.partyTitle,
    questionNumber: Math.min(game.queue.length, game.queueIndex + 1) || 1,
    totalQuestions: game.queue.length,
    storyText: showingStory ? story?.story ?? null : null,
    revealedAuthor: showAuthor ? story?.authorName ?? null : null,
    countdownValue: game.countdownValue,
    showScoreboard: game.showScoreboard,
    teams: teams.map((item) => ({ id: item.id, name: item.name, color: item.color, score: item.score })),
  }
}
