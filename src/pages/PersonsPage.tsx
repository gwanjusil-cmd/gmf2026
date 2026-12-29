import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Search, Trash2, Upload } from 'lucide-react'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { Modal } from '../components/ui/Modal'
import { useImageUrl } from '../hooks/useImageUrl'
import { exportAllData, exportQuestionZip, importBackupFile } from '../services/backup'
import { addSamplePersons, deleteSamplePersons } from '../services/sampleData'
import { useAppData } from '../store/AppContext'
import { CATEGORIES, DIFFICULTIES, type Difficulty, type Person } from '../types'
import { findDuplicateNames } from '../utils/gameLogic'

export function PersonsPage() {
  const app = useAppData()
  const fileRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)
  const backupRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('전체')
  const [difficulty, setDifficulty] = useState('전체')
  const [editing, setEditing] = useState<Person | null>(null)
  const [preview, setPreview] = useState<Person | null>(null)
  const [message, setMessage] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<Person | null>(null)
  const [dragOver, setDragOver] = useState(false)

  const filtered = useMemo(() => {
    return app.persons.filter((person) => {
      if (category !== '전체' && person.category !== category) return false
      if (difficulty !== '전체' && person.difficulty !== difficulty) return false
      if (query && !person.name.toLowerCase().includes(query.toLowerCase())) return false
      return true
    })
  }, [app.persons, category, difficulty, query])

  const handleFiles = async (files: FileList | File[]) => {
    const list = Array.from(files)
    const result = await app.addPersonsFromFiles(list)
    if (result.duplicates.length > 0) {
      setMessage(`중복 이름이 있습니다: ${result.duplicates.join(', ')}. 등록은 완료되었으니 이름을 확인해 주세요.`)
    } else {
      setMessage(`${result.added.length}명의 인물을 등록했습니다.`)
    }
  }

  return (
    <div className="flex h-screen flex-col bg-ink">
      <PageHeader title="인물 관리" subtitle="관리자가 업로드한 사진만 사용합니다. 샘플 데이터는 테스트용입니다." />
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
          <p className="text-xl">사진을 끌어다 놓거나 여러 장을 한 번에 업로드하세요. 파일명이 인물 이름으로 자동 입력됩니다.</p>
          <div className="mt-4 flex justify-center gap-3">
            <Button icon={<Upload size={18} />} onClick={() => fileRef.current?.click()}>
              사진 업로드
            </Button>
            <Button variant="ghost" onClick={() => setEditing(emptyPerson())}>
              직접 등록
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(event) => {
              if (event.target.files) void handleFiles(event.target.files)
              event.target.value = ''
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-gold/20 bg-panel px-3 py-2">
            <Search size={18} className="text-gold" />
            <input
              className="bg-transparent outline-none"
              placeholder="이름 검색"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <select className="rounded-xl border border-gold/20 bg-panel px-3 py-2" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option>전체</option>
            {CATEGORIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select className="rounded-xl border border-gold/20 bg-panel px-3 py-2" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option>전체</option>
            {DIFFICULTIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <Button variant="ghost" onClick={() => void exportQuestionZip()}>
            문제 ZIP 내보내기
          </Button>
          <Button variant="ghost" onClick={() => importRef.current?.click()}>
            문제 ZIP 가져오기
          </Button>
          <Button variant="ghost" icon={<Download size={18} />} onClick={() => void exportAllData()}>
            전체 백업
          </Button>
          <Button variant="ghost" onClick={() => backupRef.current?.click()}>
            백업 복원
          </Button>
          <Button
            variant="ghost"
            onClick={async () => {
              await addSamplePersons()
              await app.refresh()
              setMessage('테스트용 샘플 데이터를 추가했습니다. 실제 인물 사진이 아닙니다.')
            }}
          >
            샘플 추가
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              const count = await deleteSamplePersons()
              await app.refresh()
              setMessage(`테스트용 샘플 ${count}건을 삭제했습니다.`)
            }}
          >
            샘플 삭제
          </Button>
          <input ref={importRef} type="file" accept=".zip" hidden onChange={(e) => e.target.files?.[0] && void importBackupFile(e.target.files[0]).then(() => app.refresh()).then(() => setMessage('문제 데이터를 가져왔습니다.'))} />
          <input ref={backupRef} type="file" accept=".zip,.json" hidden onChange={(e) => e.target.files?.[0] && void importBackupFile(e.target.files[0]).then(() => app.refresh()).then(() => setMessage('백업을 복원했습니다.'))} />
        </div>

        {message ? <p className="text-gold">{message}</p> : null}

        <div className="min-h-0 flex-1 overflow-auto">
          <div className="grid grid-cols-4 gap-4 pb-6">
            {filtered.map((person) => (
              <PersonCard
                key={person.id}
                person={person}
                onPreview={() => setPreview(person)}
                onEdit={() => setEditing(person)}
                onDelete={() => setConfirmDelete(person)}
              />
            ))}
          </div>
        </div>
      </div>

      <PersonEditor
        person={editing}
        persons={app.persons}
        onClose={() => setEditing(null)}
        onSave={async (person, file) => {
          if (!person.id) {
            if (!file) {
              setMessage('인물 사진을 등록해 주세요.')
              return
            }
            await app.addPerson({ ...person, file, isSample: false })
          } else {
            await app.updatePerson(person, file)
          }
          setEditing(null)
        }}
      />

      <Modal open={Boolean(preview)} title={preview?.name ?? '미리보기'} onClose={() => setPreview(null)}>
        {preview ? <PreviewImage imageId={preview.imageId} /> : null}
        <p className="mt-3 text-muted">{preview?.hint || '힌트 없음'}</p>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="인물 삭제"
        message={`${confirmDelete?.name ?? ''} 인물을 삭제할까요? 사진 데이터도 함께 삭제됩니다.`}
        confirmLabel="삭제"
        danger
        onClose={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) await app.deletePerson(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />
    </div>
  )
}

function PersonCard({
  person,
  onPreview,
  onEdit,
  onDelete,
}: {
  person: Person
  onPreview: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const { url } = useImageUrl(person.imageId)
  return (
    <div className="overflow-hidden rounded-2xl border border-gold/20 bg-panel">
      <button className="block h-48 w-full bg-black" onClick={onPreview}>
        {url ? <img src={url} alt={person.name} className="h-full w-full object-contain" /> : null}
      </button>
      <div className="space-y-1 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold">{person.name}</h3>
          {person.isSample ? <span className="text-xs text-gold">테스트용</span> : null}
        </div>
        <p className="text-sm text-muted">
          {person.category} · {person.difficulty} · {person.enabled ? '사용' : '미사용'}
        </p>
        <div className="flex gap-2 pt-2">
          <Button variant="ghost" className="px-3 py-2 text-sm" onClick={onEdit}>
            수정
          </Button>
          <Button variant="danger" className="px-3 py-2 text-sm" icon={<Trash2 size={14} />} onClick={onDelete}>
            삭제
          </Button>
        </div>
      </div>
    </div>
  )
}

function PreviewImage({ imageId }: { imageId: string }) {
  const { url } = useImageUrl(imageId)
  return url ? <img src={url} alt="미리보기" className="max-h-[60vh] w-full object-contain" /> : <p>불러오는 중...</p>
}

function emptyPerson(): Person {
  return {
    id: '',
    name: '',
    category: '기타',
    difficulty: 'NORMAL',
    hint: '',
    enabled: true,
    imageId: '',
    isSample: false,
    createdAt: 0,
    updatedAt: 0,
  }
}

function PersonEditor({
  person,
  persons,
  onClose,
  onSave,
}: {
  person: Person | null
  persons: Person[]
  onClose: () => void
  onSave: (person: Person, file?: File) => Promise<void>
}) {
  const [draft, setDraft] = useState<Person | null>(person)
  const [file, setFile] = useState<File | undefined>()
  const duplicates = draft ? findDuplicateNames(persons, draft.name, draft.id || undefined) : []

  useEffect(() => {
    setDraft(person)
    setFile(undefined)
  }, [person])

  return (
    <Modal open={Boolean(person)} title={person?.id ? '인물 수정' : '인물 등록'} onClose={onClose}>
      {draft ? (
        <div className="space-y-3">
          <label className="block">
            이름
            <input className="mt-1 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </label>
          {duplicates.length > 0 ? <p className="text-crimson">같은 이름의 인물이 이미 있습니다.</p> : null}
          <label className="block">
            카테고리
            <select className="mt-1 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
              {CATEGORIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="block">
            난이도
            <select className="mt-1 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2" value={draft.difficulty} onChange={(e) => setDraft({ ...draft, difficulty: e.target.value as Difficulty })}>
              {DIFFICULTIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="block">
            추가 힌트
            <input className="mt-1 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2" value={draft.hint} onChange={(e) => setDraft({ ...draft, hint: e.target.value })} />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })} />
            사용 여부
          </label>
          <label className="block">
            사진
            <input className="mt-1 w-full" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0])} />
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
