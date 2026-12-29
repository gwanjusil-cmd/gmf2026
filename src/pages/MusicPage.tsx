import { useEffect, useRef, useState } from 'react'
import { Search, Upload } from 'lucide-react'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { Modal } from '../components/ui/Modal'
import { useAudioUrl } from '../hooks/useAudioUrl'
import { useTrackPlayback } from '../hooks/useTrackPlayback'
import { addSampleTracks, deleteSampleTracks } from '../services/sampleTracks'
import { stopTrack } from '../services/musicPlayer'
import { useAppData } from '../store/AppContext'
import type { MusicTrack } from '../types'
import { speedLabel } from '../utils/musicSpeed'

export function MusicPage() {
  const app = useAppData()
  const fileRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<MusicTrack | null>(null)
  const [preview, setPreview] = useState<MusicTrack | null>(null)
  const [previewRate, setPreviewRate] = useState(1)
  const [message, setMessage] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<MusicTrack | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const previewUrl = useAudioUrl(preview?.audioId)

  useTrackPlayback({
    enabled: Boolean(preview && previewUrl.url),
    paused: false,
    url: previewUrl.url,
    rate: previewRate,
    volume: app.settings.musicVolume,
    startSec: preview?.startSec ?? 0,
    loop: true,
  })

  useEffect(() => () => stopTrack(), [])

  const filtered = app.tracks.filter((track) => {
    const text = `${track.title} ${track.artist}`.toLowerCase()
    return !query || text.includes(query.toLowerCase())
  })

  const handleFiles = async (files: FileList | File[]) => {
    const result = await app.addTracksFromFiles(Array.from(files))
    if (result.duplicates.length > 0) {
      setMessage(`중복 제목이 있습니다: ${result.duplicates.join(', ')}. 등록은 완료되었으니 제목을 확인해 주세요.`)
    } else {
      setMessage(`${result.added.length}곡을 등록했습니다.`)
    }
  }

  return (
    <div className="flex h-screen flex-col bg-ink">
      <PageHeader title="음악 관리" subtitle="배속 퀴즈에 쓸 음원을 올립니다. 샘플은 테스트용 멜로디입니다." />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-8 py-5">
        <div
          className={`rounded-2xl border-2 border-dashed p-6 text-center ${dragOver ? 'border-gold bg-gold/10' : 'border-gold/30'}`}
          onDragOver={(event) => {
            event.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragOver(false)
            void handleFiles(event.dataTransfer.files)
          }}
        >
          <p className="text-xl">음원을 끌어다 놓거나 여러 파일을 한 번에 업로드하세요. 파일명이 곡 제목으로 자동 입력됩니다.</p>
          <div className="mt-4 flex justify-center gap-3">
            <Button icon={<Upload size={18} />} onClick={() => fileRef.current?.click()}>
              음원 업로드
            </Button>
            <Button
              variant="ghost"
              onClick={async () => {
                await addSampleTracks()
                await app.refresh()
                setMessage('테스트용 샘플 멜로디를 추가했습니다. 실제 음원이 아닙니다.')
              }}
            >
              샘플 추가
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                const count = await deleteSampleTracks()
                await app.refresh()
                setMessage(`테스트용 샘플 ${count}곡을 삭제했습니다.`)
              }}
            >
              샘플 삭제
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac"
            multiple
            hidden
            onChange={(event) => {
              if (event.target.files) void handleFiles(event.target.files)
              event.target.value = ''
            }}
          />
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-gold/20 bg-panel px-3 py-2">
          <Search size={18} className="text-gold" />
          <input className="w-full bg-transparent outline-none" placeholder="제목 또는 가수 검색" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        {message ? <p className="text-gold">{message}</p> : null}

        <div className="min-h-0 flex-1 overflow-auto">
          <div className="grid grid-cols-2 gap-4 pb-6">
            {filtered.map((track) => (
              <div key={track.id} className="rounded-2xl border border-gold/20 bg-panel p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-2xl font-bold">{track.title}</h3>
                    <p className="text-muted">{track.artist || '가수 미입력'} · {track.enabled ? '사용' : '미사용'} · 시작 {track.startSec}초</p>
                    {track.isSample ? <p className="text-sm text-gold">테스트용</p> : null}
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="ghost"
                    className="px-3 py-2 text-sm"
                    onClick={() => {
                      setPreviewRate(1)
                      setPreview(track)
                    }}
                  >
                    미리듣기
                  </Button>
                  <Button variant="ghost" className="px-3 py-2 text-sm" onClick={() => setEditing(track)}>
                    수정
                  </Button>
                  <Button variant="danger" className="px-3 py-2 text-sm" onClick={() => setConfirmDelete(track)}>
                    삭제
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(preview)}
        title={preview?.title ?? '미리듣기'}
        onClose={() => {
          stopTrack()
          setPreview(null)
        }}
      >
        <p className="text-muted">{preview?.hint || '힌트 없음'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {[1, 2, 4, 8, 16].map((rate) => (
            <Button key={rate} variant={previewRate === rate ? 'gold' : 'ghost'} className="px-3 py-2 text-sm" onClick={() => setPreviewRate(rate)}>
              {rate === 1 ? '원곡' : speedLabel(rate)}
            </Button>
          ))}
        </div>
      </Modal>

      <TrackEditor
        track={editing}
        onClose={() => setEditing(null)}
        onSave={async (track, file) => {
          await app.updateTrack(track, file)
          setEditing(null)
        }}
      />

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="음악 삭제"
        message={`${confirmDelete?.title ?? ''} 음원을 삭제할까요?`}
        confirmLabel="삭제"
        danger
        onClose={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) await app.deleteTrack(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />
    </div>
  )
}

function TrackEditor({
  track,
  onClose,
  onSave,
}: {
  track: MusicTrack | null
  onClose: () => void
  onSave: (track: MusicTrack, file?: File) => Promise<void>
}) {
  const [draft, setDraft] = useState<MusicTrack | null>(track)
  const [file, setFile] = useState<File | undefined>()

  useEffect(() => {
    setDraft(track)
    setFile(undefined)
  }, [track])

  return (
    <Modal open={Boolean(track)} title="음악 수정" onClose={onClose}>
      {draft ? (
        <div className="space-y-3">
          <label className="block">
            제목
            <input className="mt-1 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </label>
          <label className="block">
            가수
            <input className="mt-1 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2" value={draft.artist} onChange={(e) => setDraft({ ...draft, artist: e.target.value })} />
          </label>
          <label className="block">
            힌트
            <input className="mt-1 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2" value={draft.hint} onChange={(e) => setDraft({ ...draft, hint: e.target.value })} />
          </label>
          <label className="block">
            재생 시작 위치(초)
            <input className="mt-1 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2" type="number" min={0} step={0.5} value={draft.startSec} onChange={(e) => setDraft({ ...draft, startSec: Number(e.target.value) })} />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })} />
            사용 여부
          </label>
          <label className="block">
            음원 교체
            <input className="mt-1 w-full" type="file" accept="audio/*" onChange={(e) => setFile(e.target.files?.[0])} />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose}>
              취소
            </Button>
            <Button onClick={() => void onSave(draft, file)}>저장</Button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
