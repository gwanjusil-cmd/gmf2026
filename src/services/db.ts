import type {
  GameResult,
  GameSettings,
  GameState,
  MusicGameState,
  MusicTrack,
  Person,
  StoredAudio,
  StoredImage,
  Team,
  TmiGameState,
  TmiStory,
} from '../types'

const DB_NAME = 'year-end-party-quiz'
const DB_VERSION = 4

type StoreName = 'persons' | 'images' | 'tracks' | 'audio' | 'stories' | 'teams' | 'settings' | 'game' | 'results' | 'kv'

const STORE_NAMES: StoreName[] = ['persons', 'images', 'tracks', 'audio', 'stories', 'teams', 'settings', 'game', 'results', 'kv']

function ensureStores(database: IDBDatabase): void {
  if (!database.objectStoreNames.contains('persons')) database.createObjectStore('persons', { keyPath: 'id' })
  if (!database.objectStoreNames.contains('images')) database.createObjectStore('images', { keyPath: 'id' })
  if (!database.objectStoreNames.contains('tracks')) database.createObjectStore('tracks', { keyPath: 'id' })
  if (!database.objectStoreNames.contains('audio')) database.createObjectStore('audio', { keyPath: 'id' })
  if (!database.objectStoreNames.contains('stories')) database.createObjectStore('stories', { keyPath: 'id' })
  if (!database.objectStoreNames.contains('teams')) database.createObjectStore('teams', { keyPath: 'id' })
  if (!database.objectStoreNames.contains('settings')) database.createObjectStore('settings')
  if (!database.objectStoreNames.contains('game')) database.createObjectStore('game')
  if (!database.objectStoreNames.contains('results')) database.createObjectStore('results', { keyPath: 'id' })
  if (!database.objectStoreNames.contains('kv')) database.createObjectStore('kv')
}

function openWithVersion(version?: number): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = version === undefined ? indexedDB.open(DB_NAME) : indexedDB.open(DB_NAME, version)
    request.onupgradeneeded = () => ensureStores(request.result)
    request.onsuccess = () => {
      const database = request.result
      database.onversionchange = () => database.close()
      resolve(database)
    }
    request.onerror = () => reject(request.error ?? new Error('IndexedDB를 열 수 없습니다.'))
  })
}

function hasAllStores(database: IDBDatabase): boolean {
  return STORE_NAMES.every((name) => database.objectStoreNames.contains(name))
}

async function openDb(): Promise<IDBDatabase> {
  let database: IDBDatabase
  try {
    database = await openWithVersion(DB_VERSION)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'VersionError') {
      database = await openWithVersion()
    } else {
      throw error
    }
  }
  if (hasAllStores(database)) return database
  const nextVersion = database.version + 1
  database.close()
  return openWithVersion(nextVersion)
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB 작업에 실패했습니다.'))
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB 작업이 중단되었습니다.'))
  })
}

async function getAll<T>(storeName: StoreName): Promise<T[]> {
  const database = await openDb()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly')
    const request = tx.objectStore(storeName).getAll()
    request.onsuccess = () => {
      database.close()
      resolve((request.result as T[]) ?? [])
    }
    request.onerror = () => {
      database.close()
      reject(request.error)
    }
  })
}

async function getValue<T>(storeName: StoreName, key: IDBValidKey): Promise<T | undefined> {
  const database = await openDb()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly')
    const request = tx.objectStore(storeName).get(key)
    request.onsuccess = () => {
      database.close()
      resolve(request.result as T | undefined)
    }
    request.onerror = () => {
      database.close()
      reject(request.error)
    }
  })
}

async function putValue(storeName: StoreName, value: unknown, key?: IDBValidKey): Promise<void> {
  const database = await openDb()
  const tx = database.transaction(storeName, 'readwrite')
  if (key === undefined) tx.objectStore(storeName).put(value)
  else tx.objectStore(storeName).put(value, key)
  await txDone(tx)
  database.close()
}

async function replaceAll<T>(storeName: StoreName, values: T[]): Promise<void> {
  const database = await openDb()
  const tx = database.transaction(storeName, 'readwrite')
  const store = tx.objectStore(storeName)
  store.clear()
  for (const value of values) store.put(value)
  await txDone(tx)
  database.close()
}

async function deleteValue(storeName: StoreName, key: IDBValidKey): Promise<void> {
  const database = await openDb()
  const tx = database.transaction(storeName, 'readwrite')
  tx.objectStore(storeName).delete(key)
  await txDone(tx)
  database.close()
}

async function clearStore(storeName: StoreName): Promise<void> {
  const database = await openDb()
  const tx = database.transaction(storeName, 'readwrite')
  tx.objectStore(storeName).clear()
  await txDone(tx)
  database.close()
}

export const db = {
  getPersons: () => getAll<Person>('persons'),
  putPerson: (person: Person) => putValue('persons', person),
  putPersons: (persons: Person[]) => replaceAll('persons', persons),
  deletePerson: (id: string) => deleteValue('persons', id),
  clearPersons: () => clearStore('persons'),

  getImages: () => getAll<StoredImage>('images'),
  getImage: (id: string) => getValue<StoredImage>('images', id),
  putImage: (image: StoredImage) => putValue('images', image),
  deleteImage: (id: string) => deleteValue('images', id),
  clearImages: () => clearStore('images'),

  getTracks: () => getAll<MusicTrack>('tracks'),
  putTrack: (track: MusicTrack) => putValue('tracks', track),
  putTracks: (tracks: MusicTrack[]) => replaceAll('tracks', tracks),
  deleteTrack: (id: string) => deleteValue('tracks', id),
  clearTracks: () => clearStore('tracks'),

  getAudio: (id: string) => getValue<StoredAudio>('audio', id),
  putAudio: (audio: StoredAudio) => putValue('audio', audio),
  deleteAudio: (id: string) => deleteValue('audio', id),
  clearAudio: () => clearStore('audio'),

  getTeams: () => getAll<Team>('teams'),
  putTeams: (teams: Team[]) => replaceAll('teams', teams),

  getSettings: () => getValue<GameSettings>('settings', 'current'),
  putSettings: (settings: GameSettings) => putValue('settings', settings, 'current'),

  getGame: () => getValue<GameState>('game', 'current'),
  putGame: (game: GameState | null) =>
    game ? putValue('game', game, 'current') : deleteValue('game', 'current'),

  getMusicGame: () => getValue<MusicGameState>('game', 'music'),
  putMusicGame: (game: MusicGameState | null) =>
    game ? putValue('game', game, 'music') : deleteValue('game', 'music'),

  getStories: () => getAll<TmiStory>('stories'),
  putStory: (story: TmiStory) => putValue('stories', story),
  putStories: (stories: TmiStory[]) => replaceAll('stories', stories),
  deleteStory: (id: string) => deleteValue('stories', id),
  clearStories: () => clearStore('stories'),

  getTmiGame: () => getValue<TmiGameState>('game', 'tmi'),
  putTmiGame: (game: TmiGameState | null) =>
    game ? putValue('game', game, 'tmi') : deleteValue('game', 'tmi'),

  getResults: () => getAll<GameResult>('results'),
  putResult: (result: GameResult) => putValue('results', result),
  putResults: (results: GameResult[]) => replaceAll('results', results),
  clearResults: () => clearStore('results'),

  getKv: <T>(key: string) => getValue<T>('kv', key),
  putKv: (key: string, value: unknown) => putValue('kv', value, key),
}
