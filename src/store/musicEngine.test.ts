import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, createDefaultTeams } from './defaults'
import { advanceMusicSpeed, beginMusic, judgeMusic, prepareMusicGame, startMusicCountdown, tickMusicCountdown } from './musicEngine'
import type { MusicTrack } from '../types'

const tracks: MusicTrack[] = Array.from({ length: 8 }, (_, index) => ({
  id: `t${index}`,
  title: `테스트 멜로디 ${index + 1}`,
  artist: '테스트',
  hint: '',
  enabled: true,
  audioId: `a${index}`,
  isSample: true,
  startSec: 0,
  createdAt: 0,
  updatedAt: 0,
}))

describe('musicEngine', () => {
  it('정답 점수는 한 곡에 한 번만 반영된다', () => {
    const settings = { ...DEFAULT_SETTINGS, randomOrder: false, musicQuestionsPerRound: 4 }
    let snapshot = prepareMusicGame(tracks, createDefaultTeams(), settings)
    snapshot = startMusicCountdown(snapshot)
    snapshot = tickMusicCountdown(snapshot)
    snapshot = tickMusicCountdown(snapshot)
    snapshot = tickMusicCountdown(snapshot)
    snapshot = beginMusic(snapshot, 1000, settings)
    const once = judgeMusic(snapshot, 'correct', settings, 1500)
    const twice = judgeMusic(once, 'correct', settings, 1600)
    expect(once.teams[0]?.score).toBe(10)
    expect(twice.teams[0]?.score).toBe(10)
    expect(once.game.phase).toBe('result')
  })

  it('다음 배속은 지금 들리는 단계보다 한 단계 빠르다', () => {
    const settings = { ...DEFAULT_SETTINGS, randomOrder: false }
    let snapshot = prepareMusicGame(tracks, createDefaultTeams(), settings)
    snapshot = beginMusic(snapshot, 1000, settings)
    snapshot = advanceMusicSpeed(snapshot, 1)
    expect(snapshot.game.speedStage).toBe(2)
  })
})
