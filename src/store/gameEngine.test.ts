import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, createDefaultTeams } from './defaults'
import {
  advanceAfterResult,
  advanceRevealStage,
  beginPlaying,
  judge,
  prepareGame,
  startCountdown,
  tickCountdown,
} from './gameEngine'
import type { Person } from '../types'

const persons: Person[] = Array.from({ length: 24 }, (_, index) => ({
  id: `p${index}`,
  name: `테스트 ${index}`,
  category: '기타',
  difficulty: 'NORMAL',
  hint: '',
  enabled: true,
  imageId: `img${index}`,
  isSample: true,
  createdAt: 0,
  updatedAt: 0,
}))

describe('gameEngine', () => {
  it('정답 처리는 한 문제에 한 번만 반영된다', () => {
    const teams = createDefaultTeams()
    let snapshot = prepareGame(persons, teams, { ...DEFAULT_SETTINGS, randomOrder: false })
    snapshot = startCountdown(snapshot)
    snapshot = tickCountdown(snapshot)
    snapshot = tickCountdown(snapshot)
    snapshot = tickCountdown(snapshot)
    snapshot = beginPlaying(snapshot, 1000, DEFAULT_SETTINGS)
    const once = judge(snapshot, 'correct', DEFAULT_SETTINGS, 1500)
    const twice = judge(once, 'correct', DEFAULT_SETTINGS, 1600)
    expect(once.teams[0].score).toBe(10)
    expect(twice.teams[0].score).toBe(10)
  })

  it('설정한 라운드 수만큼 문제를 진행한 뒤 종료한다', () => {
    const teams = createDefaultTeams()
    const settings = { ...DEFAULT_SETTINGS, randomOrder: false, questionsPerRound: 1, totalRounds: 2, autoNext: false }
    let snapshot = prepareGame(persons, teams, settings)
    const playOne = () => {
      snapshot = startCountdown(snapshot)
      snapshot = tickCountdown(snapshot)
      snapshot = tickCountdown(snapshot)
      snapshot = tickCountdown(snapshot)
      snapshot = beginPlaying(snapshot, 1000, settings)
      snapshot = judge(snapshot, 'correct', settings, 1200)
      snapshot = advanceAfterResult(snapshot, settings)
    }
    playOne()
    playOne()
    playOne()
    playOne()
    expect(snapshot.game.phase).toBe('finished')
    expect(snapshot.game.totalQuestionsAsked).toBe(4)
  })

  it('다음 단계 공개는 현재 보이는 단계보다 한 단계 앞선다', () => {
    const teams = createDefaultTeams()
    let snapshot = prepareGame(persons, teams, { ...DEFAULT_SETTINGS, randomOrder: false })
    snapshot = startCountdown(snapshot)
    snapshot = tickCountdown(snapshot)
    snapshot = tickCountdown(snapshot)
    snapshot = tickCountdown(snapshot)
    snapshot = beginPlaying(snapshot, 1000, DEFAULT_SETTINGS)
    snapshot = advanceRevealStage(snapshot, 4, 2)
    expect(snapshot.game.revealStage).toBe(3)
  })
})
