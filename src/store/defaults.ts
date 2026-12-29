import { CATEGORIES, DIFFICULTIES, type GameSettings, type GameState, type MusicGameState, type Team, type TmiGameState } from '../types'
import { createId } from '../utils/id'

export const TEAM_COLORS = [
  '#d4af37',
  '#c41e3a',
  '#f4efe4',
  '#3d8bfd',
  '#2ecc71',
  '#e67e22',
  '#9b59b6',
  '#1abc9c',
  '#e84393',
  '#95a5a6',
]

export const DEFAULT_SETTINGS: GameSettings = {
  partyTitle: 'YEAR END PARTY',
  partySubtitle: 'WHO IS THIS?',
  gameMode: 'normal',
  timePerQuestion: 3,
  questionsPerRound: 10,
  membersPerTeam: 4,
  totalRounds: 1,
  correctScore: 10,
  wrongPenalty: 0,
  passLimit: 3,
  streakBonus: 5,
  categories: [...CATEGORIES],
  difficulties: [...DIFFICULTIES],
  randomOrder: true,
  allowDuplicates: false,
  revealAnswer: true,
  autoNext: true,
  autoNextDelay: 2,
  soundEnabled: true,
  soundVolume: 0.7,
  bgmEnabled: false,
  relaySuccessCount: 4,
  speedDuration: 60,
  photoRevealMode: 'mosaic',
  photoRevealStages: 4,
  photoRevealAuto: true,
  musicTimePerQuestion: 16,
  musicQuestionsPerRound: 4,
  musicSpeedAuto: true,
  musicSpeedOrder: 'up',
  musicVolume: 0.9,
  musicOutput: 'host',
  tmiStoryCount: 0,
  tmiRandomOrder: true,
}

export function createDefaultTeams(): Team[] {
  return [
    {
      id: createId(),
      name: '골드팀',
      color: TEAM_COLORS[0],
      score: 0,
      correct: 0,
      wrong: 0,
      pass: 0,
      streak: 0,
      maxStreak: 0,
    },
    {
      id: createId(),
      name: '레드팀',
      color: TEAM_COLORS[1],
      score: 0,
      correct: 0,
      wrong: 0,
      pass: 0,
      streak: 0,
      maxStreak: 0,
    },
  ]
}

export function createIdleGameState(): GameState {
  return {
    sessionId: createId(),
    phase: 'idle',
    previousPhase: null,
    mode: 'normal',
    currentTeamIndex: 0,
    currentRound: 1,
    questionInRound: 1,
    totalQuestionsAsked: 0,
    queue: [],
    queueIndex: 0,
    remainingPersonIds: [],
    usedPersonIds: [],
    timerDurationMs: 3000,
    timerStartedAt: null,
    timerAccumulatedMs: 0,
    countdownValue: 3,
    lastResult: null,
    revealed: false,
    scoreLocked: false,
    expireLocked: false,
    relayProgress: 0,
    relayTarget: 4,
    passesUsed: {},
    history: [],
    startedAt: null,
    finishedAt: null,
    isTiebreaker: false,
    tiebreakerTeamIds: [],
    imageError: false,
    showScoreboard: false,
    audienceOpenHint: false,
    revealStage: 0,
    revealStartedAt: null,
    revealAccumulatedMs: 0,
  }
}

export function createIdleMusicState(): MusicGameState {
  return {
    sessionId: createId(),
    phase: 'idle',
    previousPhase: null,
    currentTeamIndex: 0,
    currentRound: 1,
    questionInRound: 1,
    totalQuestionsAsked: 0,
    queue: [],
    queueIndex: 0,
    timerDurationMs: 16000,
    timerStartedAt: null,
    timerAccumulatedMs: 0,
    countdownValue: 3,
    lastResult: null,
    revealed: false,
    scoreLocked: false,
    expireLocked: false,
    passesUsed: {},
    history: [],
    startedAt: null,
    finishedAt: null,
    isTiebreaker: false,
    tiebreakerTeamIds: [],
    showScoreboard: false,
    audioError: false,
    speedStage: 0,
    speedStartedAt: null,
    speedAccumulatedMs: 0,
  }
}

export function createIdleTmiState(): TmiGameState {
  return {
    sessionId: createId(),
    phase: 'idle',
    previousPhase: null,
    queue: [],
    queueIndex: 0,
    totalAsked: 0,
    countdownValue: 3,
    revealed: false,
    showScoreboard: false,
    startedAt: null,
    finishedAt: null,
  }
}

export function resetTeamStats(team: Team): Team {
  return {
    ...team,
    score: 0,
    correct: 0,
    wrong: 0,
    pass: 0,
    streak: 0,
    maxStreak: 0,
  }
}
