import { db } from './db'

const urlCache = new Map<string, string>()

export async function getAudioUrl(audioId: string): Promise<string | null> {
  const cached = urlCache.get(audioId)
  if (cached) return cached
  const stored = await db.getAudio(audioId)
  if (!stored) return null
  const url = URL.createObjectURL(stored.blob)
  urlCache.set(audioId, url)
  return url
}

export function revokeAudioUrl(audioId: string): void {
  const url = urlCache.get(audioId)
  if (!url) return
  URL.revokeObjectURL(url)
  urlCache.delete(audioId)
}

export function revokeAllAudioUrls(): void {
  for (const url of urlCache.values()) URL.revokeObjectURL(url)
  urlCache.clear()
}
