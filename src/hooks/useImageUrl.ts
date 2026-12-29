import { useEffect, useState } from 'react'
import { getImageUrl } from '../services/imageCache'

export function useImageUrl(imageId: string | null | undefined): {
  url: string | null
  failed: boolean
} {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    setUrl(null)
    if (!imageId) return
    getImageUrl(imageId)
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
  }, [imageId])

  return { url, failed }
}
