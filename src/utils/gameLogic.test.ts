import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../store/defaults'
import {
  applyJudgement,
  buildQuestionQueue,
  filterEligiblePersons,
  getQuestionShortage,
  rankTeams,
} from './gameLogic'
import { getRemainingMs } from './time'
import type { Person, Team } from '../types'

const persons: Person[] = [
  person('1', '가', '기타', 'EASY', true),
  person('2', '나', '기타', 'NORMAL', true),
  person('3', '다', '배우', 'HARD', true),
  person('4', '라', '기타', 'EASY', false),
]

function person(
  id: string,
  name: string,
  category: string,
  difficulty: Person['difficulty'],
  enabled: boolean,
): Person {
  return {
    id,
    name,
    category,
    difficulty,
    hint: '',
    enabled,
    imageId: id,
    isSample: true,
    createdAt: 0,
    updatedAt: 0,
  }
}

function team(id: string, score: number, correct: number, wrong: number): Team {
  return {
    id,
    name: id,
    color: '#fff',
    score,
    correct,
    wrong,
    pass: 0,
    streak: 0,
    maxStreak: 0,
  }
}

describe('gameLogic', () => {
  it('사용 가능한 인물만 출제 대상으로 고른다', () => {
    const eligible = filterEligiblePersons(persons, { ...DEFAULT_SETTINGS, categories: ['기타'] })
    expect(eligible.map((item) => item.id)).toEqual(['1', '2'])
  })

  it('중복 출제를 허용하지 않으면 같은 인물을 다시 넣지 않는다', () => {
    const queue = buildQuestionQueue(persons, { ...DEFAULT_SETTINGS, allowDuplicates: false, randomOrder: false }, 2)
    expect(new Set(queue).size).toBe(queue.length)
  })

  it('문제가 부족하면 부족 개수를 계산한다', () => {
    const shortage = getQuestionShortage(persons, { ...DEFAULT_SETTINGS, questionsPerRound: 10, totalRounds: 1 }, 2)
    expect(shortage.shortage).toBeGreaterThan(0)
  })

  it('정답 시 점수와 연속 보너스를 반영한다', () => {
    const first = applyJudgement(team('t', 0, 0, 0), 'correct', DEFAULT_SETTINGS)
    const second = applyJudgement(first.team, 'correct', DEFAULT_SETTINGS)
    expect(first.gained).toBe(10)
    expect(second.gained).toBe(15)
    expect(second.team.score).toBe(25)
  })

  it('동점이면 공동 순위를 부여한다', () => {
    const ranked = rankTeams([team('a', 20, 2, 0), team('b', 20, 2, 0), team('c', 10, 1, 1)])
    expect(ranked[0].rank).toBe(1)
    expect(ranked[1].rank).toBe(1)
    expect(ranked[2].rank).toBe(3)
  })

  it('타이머는 실제 경과 시간으로 남은 시간을 계산한다', () => {
    const remaining = getRemainingMs({
      durationMs: 3000,
      startedAt: 1000,
      accumulatedMs: 0,
      running: true,
      now: 2200,
    })
    expect(remaining).toBe(1800)
  })
})
