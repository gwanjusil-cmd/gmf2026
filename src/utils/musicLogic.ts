import type { GameSettings, MusicTrack } from '../types'
import { shuffle } from './shuffle'

export function filterPlayableTracks(tracks: MusicTrack[]): MusicTrack[] {
  return tracks.filter((track) => track.enabled && track.audioId)
}

export function requiredMusicCount(settings: GameSettings, teamCount: number): number {
  return Math.max(1, settings.totalRounds) * Math.max(1, teamCount) * Math.max(1, settings.musicQuestionsPerRound)
}

export function getMusicShortage(
  tracks: MusicTrack[],
  settings: GameSettings,
  teamCount: number,
): { eligible: number; required: number; shortage: number } {
  const eligible = filterPlayableTracks(tracks).length
  const required = requiredMusicCount(settings, teamCount)
  if (settings.allowDuplicates) {
    return { eligible, required, shortage: eligible === 0 ? required : 0 }
  }
  return { eligible, required, shortage: Math.max(0, required - eligible) }
}

export function buildMusicQueue(
  tracks: MusicTrack[],
  settings: GameSettings,
  teamCount: number,
  random: () => number = Math.random,
): string[] {
  const eligible = filterPlayableTracks(tracks)
  const ordered = settings.randomOrder ? shuffle(eligible, random) : [...eligible]
  const ids = ordered.map((track) => track.id)
  const required = requiredMusicCount(settings, teamCount)
  if (ids.length === 0) return []
  if (!settings.allowDuplicates) return ids.slice(0, Math.max(required, ids.length))

  const queue: string[] = []
  while (queue.length < required) {
    const batch = settings.randomOrder ? shuffle(ids, random) : [...ids]
    for (const id of batch) {
      queue.push(id)
      if (queue.length >= required) break
    }
  }
  return queue
}

export function musicShortageMessage(shortage: number, eligible: number, required: number): string {
  if (eligible === 0) {
    return '출제 가능한 음악이 없습니다. 음악 관리에서 음원을 등록하고 사용 여부를 켜 주세요.'
  }
  if (shortage > 0) {
    return `출제 가능한 음악이 ${eligible}곡으로, 필요한 ${required}곡보다 ${shortage}곡 부족합니다. 음악을 더 올리거나 문제 수를 줄여 주세요.`
  }
  return ''
}
