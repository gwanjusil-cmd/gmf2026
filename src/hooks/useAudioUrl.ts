import { useEffect, useState } from 'react'
import { getAudioUrl } from '../services/audioCache'

export function useAudioUrl(audioId: string | null | undefined): { url: string | null; failed: boolean } {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    setUrl(null)
    if (!audioId) return
    getAudioUrl(audioId)
      .then((next) => {
        if (cancelled) return
        if (!next) setFailed(true)
        setUrl(next)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [audioId])

  return { url, failed }
}
