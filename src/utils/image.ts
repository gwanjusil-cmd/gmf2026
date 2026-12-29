const MAX_EDGE = 1600
const JPEG_QUALITY = 0.86

export async function compressImage(file: File): Promise<{ blob: Blob; mimeType: string }> {
  if (!file.type.startsWith('image/') && !file.name.toLowerCase().endsWith('.svg')) {
    throw new Error('이미지 파일만 업로드할 수 있습니다.')
  }

  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    return { blob: file, mimeType: 'image/svg+xml' }
  }

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return { blob: file, mimeType: file.type }
  }

  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result)
        else reject(new Error('이미지 변환에 실패했습니다.'))
      },
      mimeType,
      JPEG_QUALITY,
    )
  })

  return { blob, mimeType }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('이미지를 읽지 못했습니다.'))
    reader.readAsDataURL(blob)
  })
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl)
  return response.blob()
}

export function createSamplePortrait(label: string, hue: number): Blob {
  const radius = 120 + (label.length % 6) * 8
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">
  <rect width="800" height="1000" fill="#111111"/>
  <rect x="36" y="36" width="728" height="928" fill="none" stroke="#d4af37" stroke-width="6"/>
  <circle cx="400" cy="360" r="${radius}" fill="hsl(${hue} 35% 28%)"/>
  <rect x="220" y="540" width="360" height="220" rx="120" fill="hsl(${hue} 35% 22%)"/>
  <text x="400" y="880" text-anchor="middle" fill="#d4af37" font-size="32" font-family="sans-serif">테스트용 샘플</text>
  <text x="400" y="930" text-anchor="middle" fill="#9a9386" font-size="22" font-family="sans-serif">정답은 사진에 적히지 않습니다</text>
</svg>`
  return new Blob([svg], { type: 'image/svg+xml' })
}
