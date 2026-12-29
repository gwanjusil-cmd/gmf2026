import { MUSIC_SPEEDS, type MusicSpeedOrder } from '../types'

export function getMusicSpeedStage(options: {
  auto: boolean
  elapsedMs: number
  durationMs: number
  manualStage: number
  revealed: boolean
}): number {
  const stages = MUSIC_SPEEDS.length
  if (options.revealed) return stages - 1
  const autoStage = options.auto
    ? Math.min(stages - 1, Math.floor((Math.max(0, options.elapsedMs) / Math.max(1, options.durationMs)) * stages))
    : 0
  return Math.max(0, Math.min(stages - 1, Math.max(autoStage, options.manualStage)))
}

export function speedsForOrder(order: MusicSpeedOrder): number[] {
  return order === 'down' ? [...MUSIC_SPEEDS].reverse() : [...MUSIC_SPEEDS]
}

export function speedForStage(stage: number, order: MusicSpeedOrder): number {
  const speeds = speedsForOrder(order)
  const index = Math.max(0, Math.min(speeds.length - 1, stage))
  return speeds[index] ?? speeds[0] ?? 2
}

export function speedLabel(speed: number): string {
  return `${speed}배속`
}
