import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, createDefaultTeams } from './defaults'
import {
  advanceTmiQuestion,
  beginTmi,
  prepareTmiGame,
  revealTmiAuthor,
  startTmiCountdown,
  tickTmiCountdown,
} from './tmiEngine'
import { buildTmiAudienceView } from '../utils/tmiAudienceView'
import type { TmiStory } from '../types'

const stories: TmiStory[] = Array.from({ length: 4 }, (_, index) => ({
  id: `s${index}`,
  authorName: `테스트 참가자 ${index + 1}`,
  story: `테스트 사연 ${index + 1}`,
  enabled: true,
  isSample: true,
  createdAt: 0,
  updatedAt: 0,
}))

describe('tmiEngine', () => {
  it('사연을 공개하기 전에는 관객 화면에 주인공 이름이 없다', () => {
    const settings = { ...DEFAULT_SETTINGS, tmiRandomOrder: false, tmiStoryCount: 0 }
    let snapshot = prepareTmiGame(stories, createDefaultTeams(), settings)
    snapshot = startTmiCountdown(snapshot)
    snapshot = tickTmiCountdown(snapshot)
    snapshot = tickTmiCountdown(snapshot)
    snapshot = tickTmiCountdown(snapshot)
    snapshot = beginTmi(snapshot)
    const hidden = buildTmiAudienceView({
      game: snapshot.game,
      teams: snapshot.teams,
      stories,
      settings,
    })
    expect(hidden.storyText).toBe('테스트 사연 1')
    expect(hidden.revealedAuthor).toBeNull()

    snapshot = revealTmiAuthor(snapshot)
    const shown = buildTmiAudienceView({
      game: snapshot.game,
      teams: snapshot.teams,
      stories,
      settings,
    })
    expect(shown.revealedAuthor).toBe('테스트 참가자 1')
  })

  it('주인공을 공개한 뒤 다음 사연으로 넘어간다', () => {
    const settings = { ...DEFAULT_SETTINGS, tmiRandomOrder: false }
    let snapshot = prepareTmiGame(stories, createDefaultTeams(), settings)
    snapshot = beginTmi(snapshot)
    snapshot = revealTmiAuthor(snapshot)
    snapshot = advanceTmiQuestion(snapshot)
    expect(snapshot.game.queueIndex).toBe(1)
    expect(snapshot.game.revealed).toBe(false)
    expect(snapshot.game.phase).toBe('countdown')
  })
})
