import type { PhotoRevealMode } from '../types'

export function hashSeed(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function getRevealElapsedMs(options: {
  startedAt: number | null
  accumulatedMs: number
  running: boolean
  now?: number
}): number {
  const now = options.now ?? Date.now()
  if (!options.running || options.startedAt == null) {
    return Math.max(0, options.accumulatedMs)
  }
  return Math.max(0, options.accumulatedMs + (now - options.startedAt))
}

export function getRevealStage(options: {
  mode: PhotoRevealMode
  stages: number
  auto: boolean
  elapsedMs: number
  durationMs: number
  manualStage: number
  fullyRevealed: boolean
}): number {
  const stages = Math.max(1, options.stages)
  if (options.mode === 'off' || options.fullyRevealed) {
    return stages - 1
  }

  const autoStage = options.auto
    ? Math.min(stages - 1, Math.floor((options.elapsedMs / Math.max(1, options.durationMs)) * stages))
    : 0
  return Math.max(0, Math.min(stages - 1, Math.max(autoStage, options.manualStage)))
}

export function getMosaicDivisions(stage: number, stages: number): number {
  const progress = stages <= 1 ? 1 : stage / (stages - 1)
  if (progress >= 1) return 0
  return Math.max(6, Math.round(8 + progress * 56))
}

export function getPartialZoom(stage: number, stages: number): number {
  const progress = stages <= 1 ? 1 : stage / (stages - 1)
  return 3.4 - progress * 2.4
}

export function getFocusPoint(seed: number): { x: number; y: number } {
  const x = 0.28 + ((seed % 1000) / 1000) * 0.44
  const y = 0.22 + (((seed >> 10) % 1000) / 1000) * 0.36
  return { x, y }
}

export function revealModeLabel(mode: PhotoRevealMode): string {
  if (mode === 'mosaic') return '모자이크'
  if (mode === 'partial') return '부분 공개'
  if (mode === 'mosaicPartial') return '모자이크 + 부분 공개'
  return '바로 전체 공개'
}
