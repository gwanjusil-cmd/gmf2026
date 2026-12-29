interface PlayOptions {
  url: string
  rate: number
  volume: number
  startSec: number
  loop: boolean
}

let audio: HTMLAudioElement | null = null
let currentUrl = ''

function element(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio()
    audio.preload = 'auto'
  }
  return audio
}

function applyRate(node: HTMLAudioElement, rate: number): void {
  const safe = Math.max(0.5, Math.min(16, rate))
  node.preservesPitch = false
  node.playbackRate = safe
}

export async function playTrack(options: PlayOptions): Promise<void> {
  const node = element()
  node.loop = options.loop
  node.volume = Math.max(0, Math.min(1, options.volume))
  if (currentUrl !== options.url) {
    node.src = options.url
    currentUrl = options.url
  }
  const start = Math.max(0, options.startSec)
  if (Math.abs(node.currentTime - start) > 0.35 || node.playbackRate !== options.rate) {
    try {
      node.currentTime = start
    } catch {
      // metadata not ready yet
    }
  }
  applyRate(node, options.rate)
  await node.play()
  applyRate(node, options.rate)
}

export function pauseTrack(): void {
  audio?.pause()
}

export function stopTrack(): void {
  if (!audio) return
  audio.pause()
  try {
    audio.currentTime = 0
  } catch {
    // ignore
  }
}

export function currentPlaybackRate(): number {
  return audio?.playbackRate ?? 0
}

export function isTrackPlaying(): boolean {
  return Boolean(audio && !audio.paused && !audio.ended)
}
