import type {
  Difficulty,
  GameMode,
  GameResult,
  GameSettings,
  GameState,
  Person,
  RankedTeam,
  Team,
} from '../types'
import { shuffle } from './shuffle'

export function filterEligiblePersons(persons: Person[], settings: GameSettings): Person[] {
  return persons.filter((person) => {
    if (!person.enabled) return false
    if (settings.categories.length > 0 && !settings.categories.includes(person.category)) {
      return false
    }
    if (
      settings.difficulties.length > 0 &&
      !settings.difficulties.includes(person.difficulty)
    ) {
      return false
    }
    return true
  })
}

export function requiredQuestionCount(settings: GameSettings, teamCount: number): number {
  if (settings.gameMode === 'speed') {
    return Math.max(8, teamCount * 8)
  }
  if (settings.gameMode === 'relay') {
    return settings.totalRounds * teamCount * settings.relaySuccessCount
  }
  return settings.totalRounds * teamCount * settings.questionsPerRound
}

export function getQuestionShortage(
  persons: Person[],
  settings: GameSettings,
  teamCount: number,
): { eligible: number; required: number; shortage: number } {
  const eligible = filterEligiblePersons(persons, settings).length
  const required = requiredQuestionCount(settings, teamCount)
  if (settings.allowDuplicates) {
    return { eligible, required, shortage: eligible === 0 ? required : 0 }
  }
  return { eligible, required, shortage: Math.max(0, required - eligible) }
}

export function buildQuestionQueue(
  persons: Person[],
  settings: GameSettings,
  teamCount: number,
  random: () => number = Math.random,
): string[] {
  const eligible = filterEligiblePersons(persons, settings)
  const ordered = settings.randomOrder ? shuffle(eligible, random) : [...eligible]
  const ids = ordered.map((person) => person.id)
  const required = requiredQuestionCount(settings, teamCount)

  if (ids.length === 0) return []
  if (!settings.allowDuplicates) {
    return ids.slice(0, Math.max(required, ids.length))
  }

  const queue: string[] = []
  while (queue.length < required) {
    const batch = settings.randomOrder ? shuffle(ids, random) : [...ids]
    for (const id of batch) {
      queue.push(id)
      if (queue.length >= required) break
    }
  }
  return queue
}

export function currentPersonId(state: GameState): string | null {
  return state.queue[state.queueIndex] ?? null
}

export function nextPersonId(state: GameState): string | null {
  return state.queue[state.queueIndex + 1] ?? null
}

export function remainingQueue(state: GameState): string[] {
  return state.queue.slice(state.queueIndex)
}

export function applyJudgement(
  team: Team,
  result: 'correct' | 'wrong' | 'pass' | 'timeout',
  settings: GameSettings,
): { team: Team; gained: number } {
  const next = { ...team }
  let gained = 0

  if (result === 'correct') {
    next.correct += 1
    next.streak += 1
    next.maxStreak = Math.max(next.maxStreak, next.streak)
    gained = settings.correctScore
    if (next.streak >= 2 && settings.streakBonus > 0) {
      gained += settings.streakBonus
    }
    next.score += gained
  } else if (result === 'wrong' || result === 'timeout') {
    next.wrong += 1
    next.streak = 0
    gained = -Math.abs(settings.wrongPenalty)
    next.score += gained
  } else {
    next.pass += 1
    next.streak = 0
  }

  return { team: next, gained }
}

export function rankTeams(teams: Team[]): RankedTeam[] {
  const sorted = [...teams].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if (b.correct !== a.correct) return b.correct - a.correct
    return a.wrong - b.wrong
  })

  const ranked: RankedTeam[] = []
  for (let i = 0; i < sorted.length; i += 1) {
    const team = sorted[i]
    const attempts = team.correct + team.wrong
    const accuracy = attempts === 0 ? 0 : (team.correct / attempts) * 100
    const prev = ranked[i - 1]
    const rank =
      prev && prev.score === team.score && prev.correct === team.correct && prev.wrong === team.wrong
        ? prev.rank
        : i + 1
    ranked.push({ ...team, rank, accuracy })
  }
  return ranked
}

export function getWinners(ranked: RankedTeam[]): RankedTeam[] {
  if (ranked.length === 0) return []
  return ranked.filter((team) => team.rank === 1)
}

export function findDuplicateNames(persons: Person[], name: string, excludeId?: string): Person[] {
  const normalized = name.replace(/\s+/g, '').toLowerCase()
  return persons.filter(
    (person) =>
      person.id !== excludeId && person.name.replace(/\s+/g, '').toLowerCase() === normalized,
  )
}

export function canPass(state: { passesUsed: Record<string, number> }, teamId: string, settings: GameSettings): boolean {
  const used = state.passesUsed[teamId] ?? 0
  return used < settings.passLimit
}

export function nextTeamIndex(
  current: number,
  teamCount: number,
  allowedIndexes?: number[],
): number {
  if (teamCount <= 0) return 0
  if (!allowedIndexes || allowedIndexes.length === 0) {
    return (current + 1) % teamCount
  }
  const pos = allowedIndexes.indexOf(current)
  const nextPos = pos < 0 ? 0 : (pos + 1) % allowedIndexes.length
  return allowedIndexes[nextPos] ?? 0
}

export function isRoundComplete(state: GameState, settings: GameSettings, teamCount: number): boolean {
  if (state.mode === 'speed') {
    return state.currentTeamIndex >= teamCount - 1 && state.phase === 'result'
  }
  if (state.mode === 'relay') {
    return false
  }
  const questionsThisRound = teamCount * settings.questionsPerRound
  return state.questionInRound > questionsThisRound
}

export function modeLabel(mode: GameMode): string {
  if (mode === 'relay') return '릴레이 모드'
  if (mode === 'speed') return '스피드 모드'
  return '일반 모드'
}

export function difficultyLabel(difficulty: Difficulty): string {
  return difficulty
}

export function buildGameResult(
  teams: Team[],
  state: GameState,
  settings: GameSettings,
): GameResult {
  const ranked = rankTeams(teams)
  const winners = getWinners(ranked)
  return {
    id: state.sessionId,
    playedAt: Date.now(),
    mode: state.mode,
    kind: 'photo',
    winnerIds: winners.map((team) => team.id),
    isTie: winners.length > 1,
    teams: ranked,
    history: state.history,
    settingsSnapshot: settings,
  }
}

export function questionsNeededMessage(shortage: number, eligible: number, required: number): string {
  if (eligible === 0) {
    return '출제 가능한 인물이 없습니다. 인물 관리에서 사진을 등록하고 사용 여부를 켜 주세요.'
  }
  if (shortage > 0) {
    return `출제 가능한 문제가 ${eligible}개로, 필요한 ${required}개보다 ${shortage}개 부족합니다. 인물을 더 등록하거나 문제 수·라운드 수를 줄여 주세요.`
  }
  return ''
}
