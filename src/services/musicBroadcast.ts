import type { MusicAudienceView } from '../types'

export const MUSIC_CHANNEL_NAME = 'year-end-party-music'
export const MUSIC_AUDIENCE_STATE_KEY = 'year-end-party-music-audience'

export function createMusicChannel(): BroadcastChannel {
  return new BroadcastChannel(MUSIC_CHANNEL_NAME)
}

export function persistMusicAudience(state: MusicAudienceView): void {
  localStorage.setItem(MUSIC_AUDIENCE_STATE_KEY, JSON.stringify(state))
}

export function readMusicAudience(): MusicAudienceView | null {
  const raw = localStorage.getItem(MUSIC_AUDIENCE_STATE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as MusicAudienceView
  } catch {
    return null
  }
}

export function postMusicState(channel: BroadcastChannel, payload: MusicAudienceView): void {
  persistMusicAudience(payload)
  channel.postMessage({ type: 'HOST_STATE', payload })
}
