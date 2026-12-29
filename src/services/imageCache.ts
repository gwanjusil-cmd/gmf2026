import { db } from './db'

const urlCache = new Map<string, string>()
const loading = new Map<string, Promise<string | null>>()

export async function getImageUrl(imageId: string): Promise<string | null> {
  const cached = urlCache.get(imageId)
  if (cached) return cached

  const pending = loading.get(imageId)
  if (pending) return pending

  const task = (async () => {
    const stored = await db.getImage(imageId)
    if (!stored) return null
    const url = URL.createObjectURL(stored.blob)
    urlCache.set(imageId, url)
    return url
  })()

  loading.set(imageId, task)
  try {
    return await task
  } finally {
    loading.delete(imageId)
  }
}

export async function preloadImages(imageIds: string[]): Promise<void> {
  await Promise.all(
    imageIds.map(async (imageId) => {
      const url = await getImageUrl(imageId)
      if (!url) return
      await new Promise<void>((resolve) => {
        const img = new Image()
        img.onload = () => resolve()
        img.onerror = () => resolve()
        img.src = url
      })
    }),
  )
}

export function revokeImageUrl(imageId: string): void {
  const url = urlCache.get(imageId)
  if (url) {
    URL.revokeObjectURL(url)
    urlCache.delete(imageId)
  }
}

export function revokeAllImageUrls(): void {
  for (const url of urlCache.values()) URL.revokeObjectURL(url)
  urlCache.clear()
}
