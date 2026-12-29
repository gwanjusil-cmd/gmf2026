import { useEffect, useState } from 'react'
import { TmiStage } from '../components/game/TmiStage'
import { useKeyboard } from '../hooks/useKeyboard'
import { createTmiChannel, readTmiAudience } from '../services/tmiBroadcast'
import type { TmiAudienceView } from '../types'
import { toggleFullscreen } from '../utils/fullscreen'

const EMPTY: TmiAudienceView = {
  sessionId: '',
  phase: 'idle',
  partyTitle: 'YEAR END PARTY',
  questionNumber: 1,
  totalQuestions: 0,
  storyText: null,
  revealedAuthor: null,
  countdownValue: 3,
  showScoreboard: false,
  teams: [],
}

export function TmiAudiencePage() {
  const [view, setView] = useState<TmiAudienceView>(() => ({ ...EMPTY, ...(readTmiAudience() ?? {}) }))

  useKeyboard((event) => {
    if (event.key === 'f' || event.key === 'F') void toggleFullscreen()
  })

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const channel = createTmiChannel()
    channel.postMessage({ type: 'AUDIENCE_HELLO' })
    channel.onmessage = (event) => {
      if (event.data?.type === 'HOST_STATE') setView(event.data.payload as TmiAudienceView)
    }
    const retry = window.setInterval(() => channel.postMessage({ type: 'AUDIENCE_HELLO' }), 1500)
    return () => {
      window.clearInterval(retry)
      channel.close()
    }
  }, [])

  return (
    <div className="h-screen w-screen overflow-hidden">
      <TmiStage view={view} />
    </div>
  )
}
