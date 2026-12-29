import { useEffect, useRef } from 'react'
import { useImageUrl } from '../../hooks/useImageUrl'
import type { PhotoRevealMode } from '../../types'
import {
  getFocusPoint,
  getMosaicDivisions,
  getPartialZoom,
  hashSeed,
} from '../../utils/photoReveal'

interface PersonPhotoProps {
  imageId: string | null
  onError?: () => void
  revealMode?: PhotoRevealMode
  revealStage?: number
  revealStages?: number
  fullyRevealed?: boolean
}

export function PersonPhoto({
  imageId,
  onError,
  revealMode = 'off',
  revealStage = 0,
  revealStages = 4,
  fullyRevealed = true,
}: PersonPhotoProps) {
  const { url, failed } = useImageUrl(imageId)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!url || !canvasRef.current || !frameRef.current) return
    const canvas = canvasRef.current
    const frame = frameRef.current
    const image = new Image()
    let cancelled = false

    const draw = () => {
      if (cancelled) return
      const width = Math.max(1, frame.clientWidth)
      const height = Math.max(1, frame.clientHeight)
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = '#070707'
      ctx.fillRect(0, 0, width, height)

      const useReveal = revealMode !== 'off' && !fullyRevealed && revealStage < revealStages - 1
      const source = getSourceRect(image, revealMode, revealStage, revealStages, imageId ?? '', useReveal)
      const contain = fitContain(source.sw, source.sh, width, height)

      if (!useReveal || revealMode === 'partial') {
        ctx.imageSmoothingEnabled = true
        ctx.drawImage(image, source.sx, source.sy, source.sw, source.sh, contain.x, contain.y, contain.w, contain.h)
        return
      }

      const divisions = getMosaicDivisions(revealStage, revealStages)
      const tiny = document.createElement('canvas')
      tiny.width = divisions
      tiny.height = Math.max(1, Math.round((divisions * source.sh) / source.sw))
      const tinyCtx = tiny.getContext('2d')
      if (!tinyCtx) return
      tinyCtx.imageSmoothingEnabled = true
      tinyCtx.drawImage(image, source.sx, source.sy, source.sw, source.sh, 0, 0, tiny.width, tiny.height)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(tiny, 0, 0, tiny.width, tiny.height, contain.x, contain.y, contain.w, contain.h)
    }

    image.onload = draw
    image.onerror = () => onError?.()
    image.src = url

    const observer = new ResizeObserver(draw)
    observer.observe(frame)
    return () => {
      cancelled = true
      observer.disconnect()
    }
  }, [url, revealMode, revealStage, revealStages, fullyRevealed, imageId, onError])

  if (!imageId) {
    return null
  }

  if (failed) {
    return (
      <div className="text-center">
        <p className="text-3xl text-crimson">이미지를 불러오지 못했습니다</p>
        <button className="mt-4 text-xl text-gold underline" onClick={onError}>
          다른 문제로 넘어가기
        </button>
      </div>
    )
  }

  return (
    <div ref={frameRef} className="photo-frame">
      {url ? (
        <canvas ref={canvasRef} className="h-full w-full" aria-label="출제 인물" />
      ) : (
        <div className="text-2xl text-muted">사진 준비 중...</div>
      )}
    </div>
  )
}

function getSourceRect(
  image: HTMLImageElement,
  mode: PhotoRevealMode,
  stage: number,
  stages: number,
  imageId: string,
  useReveal: boolean,
): { sx: number; sy: number; sw: number; sh: number } {
  if (!useReveal || (mode !== 'partial' && mode !== 'mosaicPartial')) {
    return { sx: 0, sy: 0, sw: image.naturalWidth, sh: image.naturalHeight }
  }

  const zoom = Math.max(1, getPartialZoom(stage, stages))
  const sw = image.naturalWidth / zoom
  const sh = image.naturalHeight / zoom
  const focus = getFocusPoint(hashSeed(imageId))
  const sx = Math.min(image.naturalWidth - sw, Math.max(0, focus.x * image.naturalWidth - sw / 2))
  const sy = Math.min(image.naturalHeight - sh, Math.max(0, focus.y * image.naturalHeight - sh / 2))
  return { sx, sy, sw, sh }
}

function fitContain(srcW: number, srcH: number, boxW: number, boxH: number) {
  const scale = Math.min(boxW / srcW, boxH / srcH)
  const w = srcW * scale
  const h = srcH * scale
  return { x: (boxW - w) / 2, y: (boxH - h) / 2, w, h }
}
