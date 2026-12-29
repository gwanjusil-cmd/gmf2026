import type { AudienceViewState, BroadcastMessage } from '../types'

export const CHANNEL_NAME = 'year-end-party-quiz'
export const AUDIENCE_STATE_KEY = 'year-end-party-audience-state'

export function createChannel(): BroadcastChannel {
  return new BroadcastChannel(CHANNEL_NAME)
}

export function persistAudienceState(state: AudienceViewState): void {
  localStorage.setItem(AUDIENCE_STATE_KEY, JSON.stringify(state))
}

export function readAudienceState(): AudienceViewState | null {
  const raw = localStorage.getItem(AUDIENCE_STATE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AudienceViewState
  } catch {
    return null
  }
}

export function postHostState(channel: BroadcastChannel, payload: AudienceViewState): void {
  persistAudienceState(payload)
  const message: BroadcastMessage = { type: 'HOST_STATE', payload }
  channel.postMessage(message)
}
