import { describe, expect, it } from 'vitest'
import { synthMelody } from './wav'

describe('wav', () => {
  it('샘플 멜로디는 재생 가능한 WAV 헤더를 가진다', async () => {
    const blob = synthMelody([
      [262, 1],
      [330, 1],
      [392, 1],
    ])
    const bytes = new Uint8Array(await blob.arrayBuffer())
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('RIFF')
    expect(String.fromCharCode(...bytes.slice(8, 12))).toBe('WAVE')
    expect(blob.type).toBe('audio/wav')
    expect(blob.size).toBeGreaterThan(44)
  })
})
