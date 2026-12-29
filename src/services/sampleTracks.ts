import type { MusicTrack } from '../types'
import { createId } from '../utils/id'
import { synthMelody } from '../utils/wav'
import { revokeAudioUrl } from './audioCache'
import { db } from './db'

const SAMPLE_TRACKS: Array<{ title: string; notes: Array<[number, number]> }> = [
  {
    title: '테스트 멜로디 1',
    notes: [
      [262, 1],
      [294, 1],
      [330, 1],
      [349, 1],
      [392, 1],
      [440, 1],
      [494, 1],
      [523, 2],
    ],
  },
  {
    title: '테스트 멜로디 2',
    notes: [
      [523, 1],
      [494, 1],
      [440, 1],
      [392, 1],
      [349, 1],
      [330, 1],
      [294, 1],
      [262, 2],
    ],
  },
  {
    title: '테스트 멜로디 3',
    notes: [
      [262, 0.75],
      [330, 0.75],
      [392, 0.75],
      [523, 0.75],
      [392, 0.75],
      [330, 0.75],
      [262, 1.5],
      [349, 0.75],
      [440, 0.75],
      [523, 1.5],
    ],
  },
  {
    title: '테스트 멜로디 4',
    notes: [
      [330, 1.5],
      [392, 0.5],
      [330, 1],
      [294, 1],
      [262, 2],
      [294, 1],
      [330, 1],
      [392, 2],
    ],
  },
  {
    title: '테스트 멜로디 5',
    notes: [
      [294, 1],
      [330, 1],
      [392, 1],
      [330, 1],
      [494, 1],
      [392, 1],
      [330, 2],
    ],
  },
  {
    title: '테스트 멜로디 6',
    notes: [
      [392, 0.5],
      [392, 0.5],
      [392, 0.5],
      [330, 0.5],
      [349, 1],
      [349, 0.5],
      [349, 0.5],
      [294, 0.5],
      [330, 2],
    ],
  },
  {
    title: '테스트 멜로디 7',
    notes: [
      [220, 1],
      [262, 1],
      [330, 1],
      [220, 1],
      [247, 1],
      [294, 1],
      [370, 2],
    ],
  },
  {
    title: '테스트 멜로디 8',
    notes: [
      [523, 0.5],
      [659, 0.5],
      [784, 1],
      [659, 0.5],
      [523, 0.5],
      [392, 1],
      [523, 2],
    ],
  },
]

let seedLock: Promise<boolean> | null = null

export async function seedSampleTracksIfEmpty(): Promise<boolean> {
  if (!seedLock) {
    seedLock = (async () => {
      const tracks = await db.getTracks()
      if (tracks.length > 0) return false
      await addSampleTracks()
      return true
    })()
  }
  return seedLock
}

export async function addSampleTracks(): Promise<void> {
  const now = Date.now()
  for (const sample of SAMPLE_TRACKS) {
    const audioId = createId()
    const track: MusicTrack = {
      id: createId(),
      title: sample.title,
      artist: '테스트',
      hint: '테스트용 샘플입니다. 실제 음원이 아닙니다.',
      enabled: true,
      audioId,
      isSample: true,
      startSec: 0,
      createdAt: now,
      updatedAt: now,
    }
    await db.putAudio({
      id: audioId,
      blob: synthMelody(sample.notes),
      mimeType: 'audio/wav',
      fileName: `${sample.title}.wav`,
    })
    await db.putTrack(track)
  }
}

export async function deleteSampleTracks(): Promise<number> {
  const tracks = await db.getTracks()
  const samples = tracks.filter((track) => track.isSample)
  const remain = tracks.filter((track) => !track.isSample)
  for (const sample of samples) {
    revokeAudioUrl(sample.audioId)
    await db.deleteAudio(sample.audioId)
  }
  await db.putTracks(remain)
  return samples.length
}
