import type { Person } from '../types'
import { createId } from '../utils/id'
import { createSamplePortrait } from '../utils/image'
import { revokeImageUrl } from './imageCache'
import { db } from './db'

const SAMPLE_PEOPLE: Array<{ name: string; category: string; difficulty: Person['difficulty']; hue: number }> =
  Array.from({ length: 24 }, (_, index) => ({
    name: `테스트 인물 ${index + 1}`,
    category: index % 2 === 0 ? '파티 참석자' : '기타',
    difficulty: (['EASY', 'NORMAL', 'HARD'] as const)[index % 3],
    hue: (index * 27) % 360,
  }))

let seedLock: Promise<boolean> | null = null

export async function seedSamplePersonsIfEmpty(): Promise<boolean> {
  if (!seedLock) {
    seedLock = (async () => {
      const persons = await db.getPersons()
      if (persons.length > 0) {
        await dedupeSamplePersons(persons)
        await refreshSampleImages()
        return false
      }
      await addSamplePersons()
      return true
    })()
  }
  return seedLock
}

async function refreshSampleImages(): Promise<void> {
  const persons = await db.getPersons()
  for (const [index, person] of persons.filter((item) => item.isSample).entries()) {
    revokeImageUrl(person.imageId)
    await db.putImage({
      id: person.imageId,
      blob: createSamplePortrait(person.name, (index * 27) % 360),
      mimeType: 'image/svg+xml',
      fileName: `${person.name}.svg`,
    })
  }
}

async function dedupeSamplePersons(persons: Person[]): Promise<void> {
  const seen = new Set<string>()
  const keep: Person[] = []
  const remove: Person[] = []
  for (const person of persons) {
    if (!person.isSample) {
      keep.push(person)
      continue
    }
    if (seen.has(person.name)) remove.push(person)
    else {
      seen.add(person.name)
      keep.push(person)
    }
  }
  if (remove.length === 0) return
  for (const person of remove) {
    await db.deleteImage(person.imageId)
  }
  await db.putPersons(keep)
}

export async function addSamplePersons(): Promise<void> {
  const now = Date.now()
  for (const sample of SAMPLE_PEOPLE) {
    const imageId = createId()
    const person: Person = {
      id: createId(),
      name: sample.name,
      category: sample.category,
      difficulty: sample.difficulty,
      hint: '테스트용 샘플 데이터입니다. 실제 인물 사진이 아닙니다.',
      enabled: true,
      imageId,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    }
    await db.putImage({
      id: imageId,
      blob: createSamplePortrait(sample.name, sample.hue),
      mimeType: 'image/svg+xml',
      fileName: `${sample.name}.svg`,
    })
    await db.putPerson(person)
  }
}

export async function deleteSamplePersons(): Promise<number> {
  const persons = await db.getPersons()
  const samples = persons.filter((person) => person.isSample)
  const remain = persons.filter((person) => !person.isSample)
  for (const sample of samples) {
    await db.deleteImage(sample.imageId)
  }
  await db.putPersons(remain)
  return samples.length
}
