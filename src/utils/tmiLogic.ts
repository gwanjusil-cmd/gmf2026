import type { GameSettings, TmiStory } from '../types'
import { shuffle } from './shuffle'

export function filterPlayableStories(stories: TmiStory[]): TmiStory[] {
  return stories.filter((story) => story.enabled && story.authorName.trim() && story.story.trim())
}

export function requiredTmiCount(settings: GameSettings, eligible: number): number {
  if (settings.tmiStoryCount <= 0) return eligible
  return Math.min(eligible, settings.tmiStoryCount)
}

export function getTmiShortage(stories: TmiStory[]): { eligible: number } {
  return { eligible: filterPlayableStories(stories).length }
}

export function buildTmiQueue(
  stories: TmiStory[],
  settings: GameSettings,
  random: () => number = Math.random,
): string[] {
  const eligible = filterPlayableStories(stories)
  const ordered = settings.tmiRandomOrder ? shuffle(eligible, random) : [...eligible]
  const count = requiredTmiCount(settings, ordered.length)
  return ordered.slice(0, count).map((story) => story.id)
}

export function tmiShortageMessage(eligible: number): string {
  if (eligible === 0) {
    return '출제 가능한 사연이 없습니다. TMI 관리에서 사연을 등록하고 사용 여부를 켜 주세요.'
  }
  return ''
}
