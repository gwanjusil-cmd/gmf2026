import JSZip from 'jszip'
import type { GameResult, GameSettings, MusicTrack, Person, StoredAudio, StoredImage, Team, TmiStory } from '../types'
import { blobToDataUrl, dataUrlToBlob } from '../utils/image'
import { downloadBlob } from '../utils/csv'
import { db } from './db'
import { listStories, replaceStories } from './storyStore'
import { revokeAllAudioUrls } from './audioCache'
import { revokeAllImageUrls } from './imageCache'

interface BackupManifest {
  version: 1 | 2 | 3
  exportedAt: number
  persons: Person[]
  tracks?: MusicTrack[]
  stories?: TmiStory[]
  teams: Team[]
  settings: GameSettings
  results: GameResult[]
}

export async function exportAllData(): Promise<void> {
  const zip = await buildFullZip()
  const blob = await zip.generateAsync({ type: 'blob' })
  downloadBlob(`year-end-party-backup-${stamp()}.zip`, blob)
}

export async function exportQuestionZip(): Promise<void> {
  const zip = new JSZip()
  const persons = await db.getPersons()
  zip.file(
    'persons.json',
    JSON.stringify(
      {
        version: 1,
        exportedAt: Date.now(),
        persons,
      },
      null,
      2,
    ),
  )
  const folder = zip.folder('images')
  for (const person of persons) {
    const image = await db.getImage(person.imageId)
    if (image && folder) {
      folder.file(`${person.imageId}.${extensionFromMime(image.mimeType)}`, image.blob)
    }
  }
  const blob = await zip.generateAsync({ type: 'blob' })
  downloadBlob(`year-end-party-questions-${stamp()}.zip`, blob)
}

export async function importBackupFile(file: File): Promise<void> {
  if (file.name.toLowerCase().endsWith('.json')) {
    const text = await file.text()
    const parsed = JSON.parse(text) as BackupManifest & { images?: Record<string, string> }
    await restoreFromManifest(parsed, parsed.images ?? {})
    return
  }

  const zip = await JSZip.loadAsync(file)
  const manifestFile = zip.file('manifest.json') ?? zip.file('persons.json')
  if (!manifestFile) {
    throw new Error('백업 파일에서 인물 데이터를 찾지 못했습니다.')
  }
  const manifest = JSON.parse(await manifestFile.async('string')) as BackupManifest & {
    persons: Person[]
  }
  const images: Record<string, string> = {}
  const audios: Record<string, string> = {}
  const imageFolder = zip.folder('images')
  if (imageFolder) {
    const tasks: Promise<void>[] = []
    imageFolder.forEach((relativePath, entry) => {
      if (entry.dir) return
      tasks.push(
        (async () => {
          const blob = await entry.async('blob')
          const imageId = relativePath.replace(/\.[^/.]+$/, '')
          images[imageId] = await blobToDataUrl(blob)
        })(),
      )
    })
    await Promise.all(tasks)
  }
  const audioFolder = zip.folder('audio')
  if (audioFolder) {
    const tasks: Promise<void>[] = []
    audioFolder.forEach((relativePath, entry) => {
      if (entry.dir) return
      tasks.push(
        (async () => {
          const blob = await entry.async('blob')
          const audioId = relativePath.replace(/\.[^/.]+$/, '')
          audios[audioId] = await blobToDataUrl(blob)
        })(),
      )
    })
    await Promise.all(tasks)
  }

  if (zip.file('manifest.json')) {
    await restoreFromManifest(manifest, images, audios)
  } else {
    await restoreQuestionsOnly(manifest.persons, images)
  }
}

async function buildFullZip(): Promise<JSZip> {
  const zip = new JSZip()
  const [persons, tracks, stories, teams, settings, results, images] = await Promise.all([
    db.getPersons(),
    db.getTracks(),
    listStories().catch(() => {
      throw new Error('사연을 백업하려면 사회자 로그인이 필요합니다.')
    }),
    db.getTeams(),
    db.getSettings(),
    db.getResults(),
    db.getImages(),
  ])

  const manifest: BackupManifest = {
    version: 3,
    exportedAt: Date.now(),
    persons,
    tracks,
    stories,
    teams,
    settings: settings!,
    results,
  }
  zip.file('manifest.json', JSON.stringify(manifest, null, 2))
  const folder = zip.folder('images')
  for (const image of images) {
    folder?.file(`${image.id}.${extensionFromMime(image.mimeType)}`, image.blob)
  }
  const audioFolder = zip.folder('audio')
  for (const track of tracks) {
    const stored = await db.getAudio(track.audioId)
    if (stored && audioFolder) {
      audioFolder.file(`${track.audioId}.${audioExtension(stored.mimeType, stored.fileName)}`, stored.blob)
    }
  }
  return zip
}

async function restoreFromManifest(
  manifest: BackupManifest,
  images: Record<string, string>,
  audios: Record<string, string> = {},
): Promise<void> {
  revokeAllImageUrls()
  revokeAllAudioUrls()
  await db.clearPersons()
  await db.clearImages()
  await db.clearTracks()
  await db.clearAudio()
  await db.putPersons(manifest.persons ?? [])
  await db.putTracks(manifest.tracks ?? [])
  await replaceStories(manifest.stories ?? [])
  if (manifest.teams) await db.putTeams(manifest.teams)
  if (manifest.settings) await db.putSettings({ ...manifest.settings })
  if (manifest.results) await db.putResults(manifest.results)
  await writeImages(manifest.persons ?? [], images)
  await writeAudios(manifest.tracks ?? [], audios)
}

async function restoreQuestionsOnly(
  persons: Person[],
  images: Record<string, string>,
): Promise<void> {
  const existing = await db.getPersons()
  const merged = [...existing]
  for (const person of persons) {
    const index = merged.findIndex((item) => item.id === person.id)
    if (index >= 0) merged[index] = person
    else merged.push(person)
  }
  await db.putPersons(merged)
  await writeImages(persons, images)
}

async function writeImages(persons: Person[], images: Record<string, string>): Promise<void> {
  for (const person of persons) {
    const dataUrl = images[person.imageId]
    if (!dataUrl) continue
    const blob = await dataUrlToBlob(dataUrl)
    const stored: StoredImage = {
      id: person.imageId,
      blob,
      mimeType: blob.type || 'image/jpeg',
      fileName: `${person.name}`,
    }
    await db.putImage(stored)
  }
}

async function writeAudios(tracks: MusicTrack[], audios: Record<string, string>): Promise<void> {
  for (const track of tracks) {
    const dataUrl = audios[track.audioId]
    if (!dataUrl) continue
    const blob = await dataUrlToBlob(dataUrl)
    const stored: StoredAudio = {
      id: track.audioId,
      blob,
      mimeType: blob.type || 'audio/wav',
      fileName: track.title,
    }
    await db.putAudio(stored)
  }
}

function audioExtension(mime: string, fileName: string): string {
  const fromName = fileName.split('.').pop()
  if (fromName && fromName.length <= 4) return fromName
  if (mime.includes('wav')) return 'wav'
  if (mime.includes('ogg')) return 'ogg'
  if (mime.includes('mp4') || mime.includes('m4a')) return 'm4a'
  return 'mp3'
}

function extensionFromMime(mime: string): string {
  if (mime.includes('png')) return 'png'
  if (mime.includes('svg')) return 'svg'
  if (mime.includes('webp')) return 'webp'
  return 'jpg'
}

function stamp(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`
}
