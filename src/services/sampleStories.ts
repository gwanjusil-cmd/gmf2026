import type { TmiStory } from '../types'
import { createId } from '../utils/id'
import { db } from './db'
import { deleteStory, listStories, putStory, usesRemoteStories } from './storyStore'

const SAMPLE_STORIES: Array<{ authorName: string; story: string }> = [
  { authorName: '테스트 참가자 1', story: '올해 처음으로 밤샘 없이 계획한 여행을 다녀왔고, 기차에서 도시락을 네 개나 먹었다.' },
  { authorName: '테스트 참가자 2', story: '회사에서 발표를 앞두고 대본을 외웠는데, 당일에는 마이크만 잡고 웃음이 먼저 나왔다.' },
  { authorName: '테스트 참가자 3', story: '새로 키우기 시작한 식물이 겨울에도 잎을 내서, 매일 아침 사진으로 성장 일기를 남겼다.' },
  { authorName: '테스트 참가자 4', story: '친구와 한 달 동안 만 보 걷기에 도전했고, 마지막 날에는 한강에서 야식을 먹으며 완주를 축하했다.' },
  { authorName: '테스트 참가자 5', story: '올해 처음으로 직접 김치를 담가 이웃에게 나눠 주었고, 생각보다 맵다는 평을 들었다.' },
  { authorName: '테스트 참가자 6', story: '잃어버린 우산을 편의점에서 다시 찾았는데, 그 안에 작년 영화 티켓이 그대로 들어 있었다.' },
]

let seedLock: Promise<boolean> | null = null

export async function seedSampleStoriesIfEmpty(): Promise<boolean> {
  if (usesRemoteStories()) return false
  if (!seedLock) {
    seedLock = (async () => {
      const stories = await db.getStories()
      if (stories.length > 0) return false
      await addSampleStories()
      return true
    })()
  }
  return seedLock
}

export async function addSampleStories(): Promise<void> {
  const now = Date.now()
  for (const sample of SAMPLE_STORIES) {
    const story: TmiStory = {
      id: createId(),
      authorName: sample.authorName,
      story: sample.story,
      enabled: true,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    }
    await putStory(story)
  }
}

export async function deleteSampleStories(): Promise<number> {
  const stories = usesRemoteStories() ? await listStories() : await db.getStories()
  const samples = stories.filter((story) => story.isSample)
  for (const story of samples) {
    await deleteStory(story.id)
  }
  return samples.length
}
