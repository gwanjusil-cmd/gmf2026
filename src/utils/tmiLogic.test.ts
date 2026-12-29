import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../store/defaults'
import { buildTmiQueue } from './tmiLogic'
import type { TmiStory } from '../types'

const stories: TmiStory[] = [
  { id: 'a', authorName: '가', story: '사연 A', enabled: true, isSample: false, createdAt: 0, updatedAt: 0 },
  { id: 'b', authorName: '나', story: '사연 B', enabled: false, isSample: false, createdAt: 0, updatedAt: 0 },
  { id: 'c', authorName: '다', story: '사연 C', enabled: true, isSample: false, createdAt: 0, updatedAt: 0 },
]

describe('tmiLogic', () => {
  it('사용 중인 사연만 출제하고 개수 제한을 지킨다', () => {
    const queue = buildTmiQueue(stories, { ...DEFAULT_SETTINGS, tmiRandomOrder: false, tmiStoryCount: 1 })
    expect(queue).toEqual(['a'])
  })
})
