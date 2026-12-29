import { useEffect } from 'react'
import { pauseTrack, playTrack, stopTrack } from '../services/musicPlayer'
import { unlockAudio } from '../services/audio'

export function useTrackPlayback(options: {
  enabled: boolean
  paused: boolean
  url: string | null
  rate: number
  volume: number
  startSec: number
  loop: boolean
  onError?: () => void
}): void {
  useEffect(() => {
    if (!options.enabled || !options.url) {
      stopTrack()
      return
    }
    if (options.paused) {
      pauseTrack()
      return
    }
    let cancelled = false
    void unlockAudio().then(() => {
      if (cancelled || !options.url) return
      return playTrack({
        url: options.url,
        rate: options.rate,
        volume: options.volume,
        startSec: options.startSec,
        loop: options.loop,
      })
    }).catch(() => {
      if (!cancelled) options.onError?.()
    })
    return () => {
      cancelled = true
      stopTrack()
    }
  }, [options.enabled, options.paused, options.url, options.rate, options.volume, options.startSec, options.loop])
}
