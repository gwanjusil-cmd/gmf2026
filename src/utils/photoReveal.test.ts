import { describe, expect, it } from 'vitest'
import { getRevealElapsedMs, getRevealStage } from './photoReveal'

describe('photoReveal', () => {
  it('자동 공개는 경과 시간에 따라 단계가 올라간다', () => {
    expect(
      getRevealStage({
        mode: 'mosaic',
        stages: 4,
        auto: true,
        elapsedMs: 0,
        durationMs: 4000,
        manualStage: 0,
        fullyRevealed: false,
      }),
    ).toBe(0)

    expect(
      getRevealStage({
        mode: 'mosaic',
        stages: 4,
        auto: true,
        elapsedMs: 2500,
        durationMs: 4000,
        manualStage: 0,
        fullyRevealed: false,
      }),
    ).toBe(2)
  })

  it('사회자가 단계를 앞당기면 더 높은 단계를 사용한다', () => {
    expect(
      getRevealStage({
        mode: 'partial',
        stages: 4,
        auto: true,
        elapsedMs: 100,
        durationMs: 4000,
        manualStage: 2,
        fullyRevealed: false,
      }),
    ).toBe(2)
  })

  it('정답 공개 시 마지막 단계로 보여 준다', () => {
    expect(
      getRevealStage({
        mode: 'mosaicPartial',
        stages: 5,
        auto: false,
        elapsedMs: 0,
        durationMs: 3000,
        manualStage: 0,
        fullyRevealed: true,
      }),
    ).toBe(4)
  })

  it('공개 경과 시간은 일시정지 중에도 누적값을 유지한다', () => {
    expect(
      getRevealElapsedMs({
        startedAt: null,
        accumulatedMs: 1200,
        running: false,
      }),
    ).toBe(1200)
  })
})
