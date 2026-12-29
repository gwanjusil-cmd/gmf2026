import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { GameResult, GameSettings, GameState, MusicGameState, MusicTrack, Person, Team, TmiGameState, TmiStory } from '../types'
import { DEFAULT_SETTINGS, createDefaultTeams } from './defaults'
import { db } from '../services/db'
import { getFirebaseAuth, isFirebaseConfigured } from '../services/firebase'
import { seedSamplePersonsIfEmpty } from '../services/sampleData'
import { seedSampleTracksIfEmpty } from '../services/sampleTracks'
import { seedSampleStoriesIfEmpty } from '../services/sampleStories'
import { clearStories, deleteStory as removeStory, putStory, subscribeStories, usesRemoteStories } from '../services/storyStore'
import { createId } from '../utils/id'
import { compressImage } from '../utils/image'
import { nameFromFileName } from '../utils/filename'
import { findDuplicateNames } from '../utils/gameLogic'
import { revokeImageUrl } from '../services/imageCache'
import { revokeAudioUrl } from '../services/audioCache'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { isPublicStoryOnly } from '../utils/publicStoryOnly'

interface AppContextValue {
  ready: boolean
  loadError: string
  firebaseEnabled: boolean
  hostReady: boolean
  hostEmail: string | null
  storiesReady: boolean
  persons: Person[]
  tracks: MusicTrack[]
  stories: TmiStory[]
  teams: Team[]
  settings: GameSettings
  results: GameResult[]
  game: GameState | null
  musicGame: MusicGameState | null
  tmiGame: TmiGameState | null
  refresh: () => Promise<void>
  savePersons: (persons: Person[]) => Promise<void>
  addPerson: (input: Omit<Person, 'id' | 'createdAt' | 'updatedAt' | 'imageId'> & { file: File }) => Promise<Person>
  addPersonsFromFiles: (files: File[]) => Promise<{ added: Person[]; duplicates: string[] }>
  updatePerson: (person: Person, file?: File) => Promise<void>
  deletePerson: (id: string) => Promise<void>
  addTracksFromFiles: (files: File[]) => Promise<{ added: MusicTrack[]; duplicates: string[] }>
  updateTrack: (track: MusicTrack, file?: File) => Promise<void>
  deleteTrack: (id: string) => Promise<void>
  addStory: (input: Pick<TmiStory, 'authorName' | 'story' | 'enabled' | 'isSample'>) => Promise<TmiStory>
  updateStory: (story: TmiStory) => Promise<void>
  deleteStory: (id: string) => Promise<void>
  saveTeams: (teams: Team[]) => Promise<void>
  saveSettings: (settings: GameSettings) => Promise<void>
  saveGame: (game: GameState | null) => Promise<void>
  saveMusicGame: (game: MusicGameState | null) => Promise<void>
  saveTmiGame: (game: TmiGameState | null) => Promise<void>
  saveResult: (result: GameResult) => Promise<void>
  resetScores: () => Promise<void>
  resetAllData: () => Promise<void>
  loginHost: (email: string, password: string) => Promise<void>
  logoutHost: () => Promise<void>
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [hostReady, setHostReady] = useState(!isFirebaseConfigured())
  const [hostEmail, setHostEmail] = useState<string | null>(null)
  const [storiesReady, setStoriesReady] = useState(!usesRemoteStories())
  const [persons, setPersons] = useState<Person[]>([])
  const [tracks, setTracks] = useState<MusicTrack[]>([])
  const [stories, setStories] = useState<TmiStory[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS)
  const [results, setResults] = useState<GameResult[]>([])
  const [game, setGame] = useState<GameState | null>(null)
  const [musicGame, setMusicGame] = useState<MusicGameState | null>(null)
  const [tmiGame, setTmiGame] = useState<TmiGameState | null>(null)

  const refresh = useCallback(async () => {
    const [storedPersons, storedTracks, storedStories, storedTeams, storedSettings, storedResults, storedGame, storedMusic, storedTmi] = await Promise.all([
      db.getPersons(),
      db.getTracks(),
      usesRemoteStories() ? Promise.resolve([] as TmiStory[]) : db.getStories(),
      db.getTeams(),
      db.getSettings(),
      db.getResults(),
      db.getGame(),
      db.getMusicGame(),
      db.getTmiGame(),
    ])
    setPersons(storedPersons.sort((a, b) => b.updatedAt - a.updatedAt))
    setTracks(storedTracks.sort((a, b) => b.updatedAt - a.updatedAt))
    if (!usesRemoteStories()) {
      setStories(storedStories.sort((a, b) => b.updatedAt - a.updatedAt))
      setStoriesReady(true)
    }
    setTeams(storedTeams)
    setSettings(storedSettings ? { ...DEFAULT_SETTINGS, ...storedSettings } : DEFAULT_SETTINGS)
    setResults(storedResults.sort((a, b) => b.playedAt - a.playedAt))
    setGame(storedGame ?? null)
    setMusicGame(storedMusic ?? null)
    setTmiGame(storedTmi ?? null)
  }, [])

  useEffect(() => {
    if (isPublicStoryOnly()) {
      setReady(true)
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        await seedSamplePersonsIfEmpty()
        await seedSampleTracksIfEmpty()
        if (!usesRemoteStories()) await seedSampleStoriesIfEmpty()
        const storedTeams = await db.getTeams()
        if (storedTeams.length === 0) {
          await db.putTeams(createDefaultTeams())
        }
        const storedSettings = await db.getSettings()
        if (!storedSettings) {
          await db.putSettings(DEFAULT_SETTINGS)
        }
        if (!cancelled) {
          await refresh()
          setReady(true)
        }
      } catch {
        if (!cancelled) setLoadError('데이터를 불러오지 못했습니다. 페이지를 새로고침해 주세요.')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [refresh])

  useEffect(() => {
    if (isPublicStoryOnly() || !isFirebaseConfigured()) return
    const auth = getFirebaseAuth()
    return onAuthStateChanged(auth, (user) => {
      setHostEmail(user?.email ?? null)
      setHostReady(true)
      if (!user) {
        setStories([])
        setStoriesReady(false)
      }
    })
  }, [])

  useEffect(() => {
    if (isPublicStoryOnly() || !usesRemoteStories() || !hostEmail) return
    setStoriesReady(false)
    return subscribeStories(
      (next) => {
        setStories(next)
        setStoriesReady(true)
        setLoadError('')
      },
      () => {
        setStoriesReady(false)
      },
    )
  }, [hostEmail])

  const savePersons = useCallback(async (next: Person[]) => {
    await db.putPersons(next)
    setPersons([...next].sort((a, b) => b.updatedAt - a.updatedAt))
  }, [])

  const addPerson = useCallback(
    async (input: Omit<Person, 'id' | 'createdAt' | 'updatedAt' | 'imageId'> & { file: File }) => {
      const compressed = await compressImage(input.file)
      const imageId = createId()
      const now = Date.now()
      const person: Person = {
        id: createId(),
        name: input.name,
        category: input.category,
        difficulty: input.difficulty,
        hint: input.hint,
        enabled: input.enabled,
        imageId,
        isSample: input.isSample,
        createdAt: now,
        updatedAt: now,
      }
      await db.putImage({
        id: imageId,
        blob: compressed.blob,
        mimeType: compressed.mimeType,
        fileName: input.file.name,
      })
      await db.putPerson(person)
      setPersons((prev) => [person, ...prev])
      return person
    },
    [],
  )

  const addPersonsFromFiles = useCallback(
    async (files: File[]) => {
      const added: Person[] = []
      const duplicates: string[] = []
      const current = await db.getPersons()
      for (const file of files) {
        if (!file.type.startsWith('image/') && !file.name.toLowerCase().endsWith('.svg')) continue
        const name = nameFromFileName(file.name) || '이름 없음'
        if (findDuplicateNames([...current, ...added], name).length > 0) {
          duplicates.push(name)
        }
        const person = await addPerson({
          name,
          category: '기타',
          difficulty: 'NORMAL',
          hint: '',
          enabled: true,
          isSample: false,
          file,
        })
        added.push(person)
      }
      return { added, duplicates }
    },
    [addPerson],
  )

  const updatePerson = useCallback(async (person: Person, file?: File) => {
    let imageId = person.imageId
    if (file) {
      const compressed = await compressImage(file)
      await db.putImage({
        id: imageId,
        blob: compressed.blob,
        mimeType: compressed.mimeType,
        fileName: file.name,
      })
      revokeImageUrl(imageId)
    }
    const next = { ...person, imageId, updatedAt: Date.now() }
    await db.putPerson(next)
    setPersons((prev) => prev.map((item) => (item.id === next.id ? next : item)).sort((a, b) => b.updatedAt - a.updatedAt))
  }, [])

  const deletePerson = useCallback(async (id: string) => {
    const person = (await db.getPersons()).find((item) => item.id === id)
    if (!person) return
    await db.deletePerson(id)
    await db.deleteImage(person.imageId)
    revokeImageUrl(person.imageId)
    setPersons((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const addTracksFromFiles = useCallback(async (files: File[]) => {
    const added: MusicTrack[] = []
    const duplicates: string[] = []
    const current = await db.getTracks()
    for (const file of files) {
      if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(file.name)) continue
      const title = nameFromFileName(file.name) || '제목 없음'
      if (current.some((track) => track.title.replace(/\s+/g, '').toLowerCase() === title.replace(/\s+/g, '').toLowerCase()) || added.some((track) => track.title === title)) {
        duplicates.push(title)
      }
      const audioId = createId()
      const now = Date.now()
      const track: MusicTrack = {
        id: createId(),
        title,
        artist: '',
        hint: '',
        enabled: true,
        audioId,
        isSample: false,
        startSec: 0,
        createdAt: now,
        updatedAt: now,
      }
      await db.putAudio({
        id: audioId,
        blob: file,
        mimeType: file.type || 'audio/mpeg',
        fileName: file.name,
      })
      await db.putTrack(track)
      added.push(track)
    }
    setTracks((prev) => [...added, ...prev])
    return { added, duplicates }
  }, [])

  const updateTrack = useCallback(async (track: MusicTrack, file?: File) => {
    if (file) {
      await db.putAudio({
        id: track.audioId,
        blob: file,
        mimeType: file.type || 'audio/mpeg',
        fileName: file.name,
      })
      revokeAudioUrl(track.audioId)
    }
    const next = { ...track, updatedAt: Date.now() }
    await db.putTrack(next)
    setTracks((prev) => prev.map((item) => (item.id === next.id ? next : item)).sort((a, b) => b.updatedAt - a.updatedAt))
  }, [])

  const deleteTrack = useCallback(async (id: string) => {
    const track = (await db.getTracks()).find((item) => item.id === id)
    if (!track) return
    await db.deleteTrack(id)
    await db.deleteAudio(track.audioId)
    revokeAudioUrl(track.audioId)
    setTracks((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const addStory = useCallback(async (input: Pick<TmiStory, 'authorName' | 'story' | 'enabled' | 'isSample'>) => {
    const now = Date.now()
    const story: TmiStory = {
      id: createId(),
      authorName: input.authorName.trim(),
      story: input.story.trim(),
      enabled: input.enabled,
      isSample: input.isSample,
      createdAt: now,
      updatedAt: now,
    }
    await putStory(story)
    if (!usesRemoteStories() || hostEmail) {
      setStories((prev) => [story, ...prev.filter((item) => item.id !== story.id)])
    }
    return story
  }, [hostEmail])

  const updateStory = useCallback(async (story: TmiStory) => {
    const next = { ...story, authorName: story.authorName.trim(), story: story.story.trim(), updatedAt: Date.now() }
    await putStory(next)
    setStories((prev) => prev.map((item) => (item.id === next.id ? next : item)).sort((a, b) => b.updatedAt - a.updatedAt))
  }, [])

  const deleteStory = useCallback(async (id: string) => {
    await removeStory(id)
    setStories((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const saveTeams = useCallback(async (next: Team[]) => {
    await db.putTeams(next)
    setTeams(next)
  }, [])

  const saveSettings = useCallback(async (next: GameSettings) => {
    await db.putSettings(next)
    setSettings(next)
  }, [])

  const saveGame = useCallback(async (next: GameState | null) => {
    await db.putGame(next)
    setGame(next)
  }, [])

  const saveMusicGame = useCallback(async (next: MusicGameState | null) => {
    await db.putMusicGame(next)
    setMusicGame(next)
  }, [])

  const saveTmiGame = useCallback(async (next: TmiGameState | null) => {
    await db.putTmiGame(next)
    setTmiGame(next)
  }, [])

  const saveResult = useCallback(async (result: GameResult) => {
    await db.putResult(result)
    setResults((prev) => [result, ...prev.filter((item) => item.id !== result.id)])
  }, [])

  const resetScores = useCallback(async () => {
    const nextTeams = teams.map((team) => ({
      ...team,
      score: 0,
      correct: 0,
      wrong: 0,
      pass: 0,
      streak: 0,
      maxStreak: 0,
    }))
    await db.putTeams(nextTeams)
    await db.putGame(null)
    await db.putMusicGame(null)
    await db.putTmiGame(null)
    setTeams(nextTeams)
    setGame(null)
    setMusicGame(null)
    setTmiGame(null)
  }, [teams])

  const resetAllData = useCallback(async () => {
    await db.clearPersons()
    await db.clearImages()
    await db.clearTracks()
    await db.clearAudio()
    await clearStories()
    await db.clearResults()
    await db.putGame(null)
    await db.putMusicGame(null)
    await db.putTmiGame(null)
    await db.putTeams(createDefaultTeams())
    await db.putSettings(DEFAULT_SETTINGS)
    await refresh()
  }, [refresh])

  const loginHost = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password)
  }, [])

  const logoutHost = useCallback(async () => {
    if (!isFirebaseConfigured()) return
    await signOut(getFirebaseAuth())
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      loadError,
      firebaseEnabled: isFirebaseConfigured(),
      hostReady,
      hostEmail,
      storiesReady,
      persons,
      tracks,
      stories,
      teams,
      settings,
      results,
      game,
      musicGame,
      tmiGame,
      refresh,
      savePersons,
      addPerson,
      addPersonsFromFiles,
      updatePerson,
      deletePerson,
      addTracksFromFiles,
      updateTrack,
      deleteTrack,
      addStory,
      updateStory,
      deleteStory,
      saveTeams,
      saveSettings,
      saveGame,
      saveMusicGame,
      saveTmiGame,
      saveResult,
      resetScores,
      resetAllData,
      loginHost,
      logoutHost,
    }),
    [
      ready,
      loadError,
      hostReady,
      hostEmail,
      storiesReady,
      persons,
      tracks,
      stories,
      teams,
      settings,
      results,
      game,
      musicGame,
      tmiGame,
      refresh,
      savePersons,
      addPerson,
      addPersonsFromFiles,
      updatePerson,
      deletePerson,
      addTracksFromFiles,
      updateTrack,
      deleteTrack,
      addStory,
      updateStory,
      deleteStory,
      saveTeams,
      saveSettings,
      saveGame,
      saveMusicGame,
      saveTmiGame,
      saveResult,
      resetScores,
      resetAllData,
      loginHost,
      logoutHost,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppData(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('AppProvider가 필요합니다.')
  return ctx
}
