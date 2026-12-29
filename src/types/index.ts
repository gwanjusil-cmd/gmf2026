export const CATEGORIES = [
  '국내 가수',
  '해외 가수',
  '배우',
  '방송인',
  '운동선수',
  '유명 인물',
  '애니메이션 캐릭터',
  '파티 참석자',
  '기타',
] as const

export type Category = (typeof CATEGORIES)[number] | string

export const DIFFICULTIES = ['EASY', 'NORMAL', 'HARD'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export const GAME_MODES = ['normal', 'relay', 'speed'] as const
export type GameMode = (typeof GAME_MODES)[number]

export const PHOTO_REVEAL_MODES = ['off', 'mosaic', 'partial', 'mosaicPartial'] as const
export type PhotoRevealMode = (typeof PHOTO_REVEAL_MODES)[number]

export const MUSIC_SPEEDS = [2, 4, 8, 16] as const
export type MusicSpeed = (typeof MUSIC_SPEEDS)[number]

export const MUSIC_SPEED_ORDERS = ['up', 'down'] as const
export type MusicSpeedOrder = (typeof MUSIC_SPEED_ORDERS)[number]

export const MUSIC_OUTPUTS = ['host', 'audience'] as const
export type MusicOutput = (typeof MUSIC_OUTPUTS)[number]

export const GAME_KINDS = ['photo', 'music', 'tmi'] as const
export type GameKind = (typeof GAME_KINDS)[number]

export const GAME_PHASES = [
  'idle',
  'ready',
  'countdown',
  'playing',
  'paused',
  'result',
  'roundSuccess',
  'roundFail',
  'scoreboard',
  'finished',
] as const
export type GamePhase = (typeof GAME_PHASES)[number]

export type JudgeResult = 'correct' | 'wrong' | 'pass' | 'timeout'

export interface Person {
  id: string
  name: string
  category: string
  difficulty: Difficulty
  hint: string
  enabled: boolean
  imageId: string
  isSample: boolean
  createdAt: number
  updatedAt: number
}

export interface StoredImage {
  id: string
  blob: Blob
  mimeType: string
  fileName: string
}

export interface MusicTrack {
  id: string
  title: string
  artist: string
  hint: string
  enabled: boolean
  audioId: string
  isSample: boolean
  startSec: number
  createdAt: number
  updatedAt: number
}

export interface StoredAudio {
  id: string
  blob: Blob
  mimeType: string
  fileName: string
}

export interface TmiStory {
  id: string
  authorName: string
  story: string
  enabled: boolean
  isSample: boolean
  createdAt: number
  updatedAt: number
}

export interface Team {
  id: string
  name: string
  color: string
  score: number
  correct: number
  wrong: number
  pass: number
  streak: number
  maxStreak: number
}

export interface GameSettings {
  partyTitle: string
  partySubtitle: string
  gameMode: GameMode
  timePerQuestion: number
  questionsPerRound: number
  membersPerTeam: number
  totalRounds: number
  correctScore: number
  wrongPenalty: number
  passLimit: number
  streakBonus: number
  categories: string[]
  difficulties: Difficulty[]
  randomOrder: boolean
  allowDuplicates: boolean
  revealAnswer: boolean
  autoNext: boolean
  autoNextDelay: number
  soundEnabled: boolean
  soundVolume: number
  bgmEnabled: boolean
  relaySuccessCount: number
  speedDuration: number
  photoRevealMode: PhotoRevealMode
  photoRevealStages: number
  photoRevealAuto: boolean
  musicTimePerQuestion: number
  musicQuestionsPerRound: number
  musicSpeedAuto: boolean
  musicSpeedOrder: MusicSpeedOrder
  musicVolume: number
  musicOutput: MusicOutput
  tmiStoryCount: number
  tmiRandomOrder: boolean
}

export interface QuestionRecord {
  personId: string
  teamId: string
  result: JudgeResult
  round: number
  questionNumber: number
  answeredAt: number
}

export interface GameState {
  sessionId: string
  phase: GamePhase
  previousPhase: GamePhase | null
  mode: GameMode
  currentTeamIndex: number
  currentRound: number
  questionInRound: number
  totalQuestionsAsked: number
  queue: string[]
  queueIndex: number
  remainingPersonIds: string[]
  usedPersonIds: string[]
  timerDurationMs: number
  timerStartedAt: number | null
  timerAccumulatedMs: number
  countdownValue: number
  lastResult: JudgeResult | null
  revealed: boolean
  scoreLocked: boolean
  expireLocked: boolean
  relayProgress: number
  relayTarget: number
  passesUsed: Record<string, number>
  history: QuestionRecord[]
  startedAt: number | null
  finishedAt: number | null
  isTiebreaker: boolean
  tiebreakerTeamIds: string[]
  imageError: boolean
  showScoreboard: boolean
  audienceOpenHint: boolean
  revealStage: number
  revealStartedAt: number | null
  revealAccumulatedMs: number
}

export interface RankedTeam extends Team {
  rank: number
  accuracy: number
}

export interface GameResult {
  id: string
  playedAt: number
  mode: GameMode
  kind?: GameKind
  winnerIds: string[]
  isTie: boolean
  teams: RankedTeam[]
  history: QuestionRecord[]
  settingsSnapshot: GameSettings
}

export interface MusicGameState {
  sessionId: string
  phase: GamePhase
  previousPhase: GamePhase | null
  currentTeamIndex: number
  currentRound: number
  questionInRound: number
  totalQuestionsAsked: number
  queue: string[]
  queueIndex: number
  timerDurationMs: number
  timerStartedAt: number | null
  timerAccumulatedMs: number
  countdownValue: number
  lastResult: JudgeResult | null
  revealed: boolean
  scoreLocked: boolean
  expireLocked: boolean
  passesUsed: Record<string, number>
  history: QuestionRecord[]
  startedAt: number | null
  finishedAt: number | null
  isTiebreaker: boolean
  tiebreakerTeamIds: string[]
  showScoreboard: boolean
  audioError: boolean
  speedStage: number
  speedStartedAt: number | null
  speedAccumulatedMs: number
}

export interface MusicAudienceView {
  sessionId: string
  phase: GamePhase
  partyTitle: string
  teamName: string
  teamColor: string
  teamScore: number
  questionNumber: number
  totalQuestions: number
  remainingMs: number
  timerDurationMs: number
  timerStartedAt: number | null
  timerAccumulatedMs: number
  timerRunning: boolean
  streak: number
  lastResult: JudgeResult | null
  revealedTitle: string | null
  revealedArtist: string | null
  countdownValue: number
  showScoreboard: boolean
  teams: Array<{ id: string; name: string; color: string; score: number }>
  winnerNames: string[]
  speeds: number[]
  speedStage: number
  speedStartedAt: number | null
  speedAccumulatedMs: number
  speedRunning: boolean
  speedDurationMs: number
  speedAuto: boolean
  audioId: string | null
  startSec: number
  musicOutput: MusicOutput
  musicVolume: number
  playbackRate: number
  audioError: boolean
}

export interface TmiGameState {
  sessionId: string
  phase: GamePhase
  previousPhase: GamePhase | null
  queue: string[]
  queueIndex: number
  totalAsked: number
  countdownValue: number
  revealed: boolean
  showScoreboard: boolean
  startedAt: number | null
  finishedAt: number | null
}

export interface TmiAudienceView {
  sessionId: string
  phase: GamePhase
  partyTitle: string
  questionNumber: number
  totalQuestions: number
  storyText: string | null
  revealedAuthor: string | null
  countdownValue: number
  showScoreboard: boolean
  teams: Array<{ id: string; name: string; color: string; score: number }>
}

export interface AudienceViewState {
  sessionId: string
  phase: GamePhase
  partyTitle: string
  partySubtitle: string
  teamName: string
  teamColor: string
  teamScore: number
  questionNumber: number
  totalQuestions: number
  remainingMs: number
  timerDurationMs: number
  timerStartedAt: number | null
  timerAccumulatedMs: number
  timerRunning: boolean
  imageId: string | null
  streak: number
  lastResult: JudgeResult | null
  revealedName: string | null
  countdownValue: number
  mode: GameMode
  relayProgress: number
  relayTarget: number
  showScoreboard: boolean
  teams: Array<{ id: string; name: string; color: string; score: number }>
  imageError: boolean
  winnerNames: string[]
  photoRevealMode: PhotoRevealMode
  photoRevealStages: number
  photoRevealStage: number
  photoRevealFully: boolean
  revealStartedAt: number | null
  revealAccumulatedMs: number
  revealRunning: boolean
  revealDurationMs: number
  photoRevealAuto: boolean
}

export type BroadcastMessage =
  | { type: 'HOST_STATE'; payload: AudienceViewState }
  | { type: 'AUDIENCE_HELLO' }
  | { type: 'HOST_CLOSED' }

export interface AppSnapshot {
  persons: Person[]
  teams: Team[]
  tracks: MusicTrack[]
  stories: TmiStory[]
  settings: GameSettings
  results: GameResult[]
  game: GameState | null
  musicGame: MusicGameState | null
  tmiGame: TmiGameState | null
}
