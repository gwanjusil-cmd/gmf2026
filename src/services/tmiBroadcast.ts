import type { TmiAudienceView } from '../types'

export const TMI_CHANNEL_NAME = 'year-end-party-tmi'
export const TMI_AUDIENCE_STATE_KEY = 'year-end-party-tmi-audience'

export function createTmiChannel(): BroadcastChannel {
  return new BroadcastChannel(TMI_CHANNEL_NAME)
}

export function persistTmiAudience(state: TmiAudienceView): void {
  localStorage.setItem(TMI_AUDIENCE_STATE_KEY, JSON.stringify(state))
}

export function readTmiAudience(): TmiAudienceView | null {
  const raw = localStorage.getItem(TMI_AUDIENCE_STATE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as TmiAudienceView
  } catch {
    return null
  }
}

export function postTmiState(channel: BroadcastChannel, payload: TmiAudienceView): void {
  persistTmiAudience(payload)
  channel.postMessage({ type: 'HOST_STATE', payload })
}
