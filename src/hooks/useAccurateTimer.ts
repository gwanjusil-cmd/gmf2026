import { useEffect, useState } from 'react'
import { getRemainingMs } from '../utils/time'

export function useAccurateTimer(options: {
  durationMs: number
  startedAt: number | null
  accumulatedMs: number
  running: boolean
}): number {
  const [remaining, setRemaining] = useState(() =>
    getRemainingMs({
      durationMs: options.durationMs,
      startedAt: options.startedAt,
      accumulatedMs: options.accumulatedMs,
      running: options.running,
    }),
  )

  useEffect(() => {
    const update = () => {
      setRemaining(
        getRemainingMs({
          durationMs: options.durationMs,
          startedAt: options.startedAt,
          accumulatedMs: options.accumulatedMs,
          running: options.running,
        }),
      )
    }
    update()
    if (!options.running) return
    let frame = 0
    const loop = () => {
      update()
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [options.durationMs, options.startedAt, options.accumulatedMs, options.running])

  return remaining
}
