import { describe, expect, it } from 'vitest'
import { getMusicSpeedStage, speedForStage } from './musicSpeed'

describe('musicSpeed', () => {
  it('자동 진행은 2배속에서 16배속으로 올라간다', () => {
    expect(
      getMusicSpeedStage({
        auto: true,
        elapsedMs: 0,
        durationMs: 16000,
        manualStage: 0,
        revealed: false,
      }),
    ).toBe(0)
    expect(speedForStage(0, 'up')).toBe(2)

    expect(
      getMusicSpeedStage({
        auto: true,
        elapsedMs: 9000,
        durationMs: 16000,
        manualStage: 0,
        revealed: false,
      }),
    ).toBe(2)
    expect(speedForStage(2, 'up')).toBe(8)
  })

  it('느린 순서에서는 16배속부터 시작한다', () => {
    expect(speedForStage(0, 'down')).toBe(16)
    expect(speedForStage(3, 'down')).toBe(2)
  })

  it('사회자가 단계를 앞당기면 더 높은 단계를 쓴다', () => {
    expect(
      getMusicSpeedStage({
        auto: true,
        elapsedMs: 100,
        durationMs: 16000,
        manualStage: 3,
        revealed: false,
      }),
    ).toBe(3)
  })
})
