export function getRemainingMs(options: {
  durationMs: number
  startedAt: number | null
  accumulatedMs: number
  now?: number
  running: boolean
}): number {
  const { durationMs, startedAt, accumulatedMs, running } = options
  const now = options.now ?? Date.now()
  if (!running || startedAt == null) {
    return Math.max(0, durationMs - accumulatedMs)
  }
  const elapsed = accumulatedMs + (now - startedAt)
  return Math.max(0, durationMs - elapsed)
}

export function formatTimer(ms: number): string {
  const totalSeconds = Math.max(0, ms / 1000)
  if (totalSeconds >= 10) {
    return totalSeconds.toFixed(1)
  }
  return totalSeconds.toFixed(2)
}
