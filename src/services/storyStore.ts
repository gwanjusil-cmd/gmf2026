import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore'
import type { TmiStory } from '../types'
import { db } from './db'
import { getFirebaseDb, isFirebaseConfigured } from './firebase'

const STORIES = 'stories'

function sortStories(stories: TmiStory[]): TmiStory[] {
  return [...stories].sort((a, b) => b.updatedAt - a.updatedAt)
}

function asStory(id: string, data: Record<string, unknown>): TmiStory | null {
  const authorName = typeof data.authorName === 'string' ? data.authorName : ''
  const story = typeof data.story === 'string' ? data.story : ''
  if (!authorName || !story) return null
  return {
    id,
    authorName,
    story,
    enabled: data.enabled !== false,
    isSample: data.isSample === true,
    createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
  }
}

export function usesRemoteStories(): boolean {
  return isFirebaseConfigured()
}

export async function listStories(): Promise<TmiStory[]> {
  if (!usesRemoteStories()) return sortStories(await db.getStories())
  const snapshot = await getDocs(collection(getFirebaseDb(), STORIES))
  const stories = snapshot.docs
    .map((item) => asStory(item.id, item.data() as Record<string, unknown>))
    .filter((item): item is TmiStory => item !== null)
  return sortStories(stories)
}

export function subscribeStories(onChange: (stories: TmiStory[]) => void, onError: (error: Error) => void): () => void {
  if (!usesRemoteStories()) {
    void listStories().then(onChange).catch((error: unknown) => {
      onError(error instanceof Error ? error : new Error('사연을 불러오지 못했습니다.'))
    })
    return () => undefined
  }
  return onSnapshot(
    collection(getFirebaseDb(), STORIES),
    (snapshot) => {
      const stories = snapshot.docs
        .map((item) => asStory(item.id, item.data() as Record<string, unknown>))
        .filter((item): item is TmiStory => item !== null)
      onChange(sortStories(stories))
    },
    (error) => onError(error),
  )
}

export async function putStory(story: TmiStory): Promise<void> {
  if (!usesRemoteStories()) {
    await db.putStory(story)
    return
  }
  await setDoc(doc(getFirebaseDb(), STORIES, story.id), {
    authorName: story.authorName,
    story: story.story,
    enabled: story.enabled,
    isSample: story.isSample,
    createdAt: story.createdAt,
    updatedAt: story.updatedAt,
  })
}

export async function deleteStory(id: string): Promise<void> {
  if (!usesRemoteStories()) {
    await db.deleteStory(id)
    return
  }
  await deleteDoc(doc(getFirebaseDb(), STORIES, id))
}

export async function replaceStories(stories: TmiStory[]): Promise<void> {
  if (!usesRemoteStories()) {
    await db.putStories(stories)
    return
  }
  const firestore = getFirebaseDb()
  const existing = await getDocs(collection(firestore, STORIES))
  const batch = writeBatch(firestore)
  for (const item of existing.docs) batch.delete(item.ref)
  for (const story of stories) {
    batch.set(doc(firestore, STORIES, story.id), {
      authorName: story.authorName,
      story: story.story,
      enabled: story.enabled,
      isSample: story.isSample,
      createdAt: story.createdAt,
      updatedAt: story.updatedAt,
    })
  }
  await batch.commit()
}

export async function clearStories(): Promise<void> {
  await replaceStories([])
}
