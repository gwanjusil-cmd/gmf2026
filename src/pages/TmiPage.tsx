import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { Modal } from '../components/ui/Modal'
import { addSampleStories, deleteSampleStories } from '../services/sampleStories'
import { useAppData } from '../store/AppContext'
import type { TmiStory } from '../types'

export function TmiPage() {
  const navigate = useNavigate()
  const app = useAppData()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<TmiStory | null>(null)
  const [message, setMessage] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<TmiStory | null>(null)

  const filtered = app.stories.filter((story) => {
    const text = `${story.authorName} ${story.story}`.toLowerCase()
    return !query || text.includes(query.toLowerCase())
  })

  return (
    <div className="flex h-screen flex-col bg-ink">
      <PageHeader title="TMI 관리" subtitle="올해의 사연과 주인공 이름을 등록합니다. 샘플은 테스트용입니다." />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-8 py-5">
        <div className="rounded-2xl border border-gold/30 p-6">
          <p className="text-xl">참가자의 올해 사연을 등록하세요. 게임 중에는 사연만 공개되고, 주인공 이름은 사회자가 공개할 때 나타납니다.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button onClick={() => setEditing(emptyStory())}>사연 등록</Button>
            <Button variant="ivory" onClick={() => navigate('/unplugged')}>
              참가자 작성 화면
            </Button>
            <Button
              variant="ghost"
              onClick={async () => {
                await addSampleStories()
                await app.refresh()
                setMessage('테스트용 샘플 사연을 추가했습니다. 실제 참가자 사연이 아닙니다.')
              }}
            >
              샘플 추가
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                const count = await deleteSampleStories()
                await app.refresh()
                setMessage(`테스트용 샘플 ${count}개를 삭제했습니다.`)
              }}
            >
              샘플 삭제
            </Button>
            {app.firebaseEnabled ? (
              <Button variant="ghost" onClick={() => void app.logoutHost()}>
                사회자 로그아웃
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-gold/20 bg-panel px-3 py-2">
          <Search size={18} className="text-gold" />
          <input className="w-full bg-transparent outline-none" placeholder="이름 또는 사연 검색" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        {message ? <p className="text-gold">{message}</p> : null}

        <div className="min-h-0 flex-1 overflow-auto">
          <div className="grid grid-cols-2 gap-4 pb-6">
            {filtered.map((story) => (
              <div key={story.id} className="rounded-2xl border border-gold/20 bg-panel p-4">
                <h3 className="text-2xl font-bold">{story.authorName}</h3>
                <p className="mt-2 text-lg text-ivory/90">{story.story}</p>
                <p className="mt-2 text-muted">{story.enabled ? '사용' : '미사용'}</p>
                {story.isSample ? <p className="text-sm text-gold">테스트용 샘플입니다. 실제 참가자 사연이 아닙니다.</p> : null}
                <div className="mt-4 flex gap-2">
                  <Button variant="ghost" className="px-3 py-2 text-sm" onClick={() => setEditing(story)}>
                    수정
                  </Button>
                  <Button variant="danger" className="px-3 py-2 text-sm" onClick={() => setConfirmDelete(story)}>
                    삭제
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <StoryEditor
        story={editing}
        onClose={() => setEditing(null)}
        onSave={async (story) => {
          if (story.id) await app.updateStory(story)
          else await app.addStory(story)
          setEditing(null)
        }}
      />

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="사연 삭제"
        message={`${confirmDelete?.authorName ?? ''}의 사연을 삭제할까요?`}
        confirmLabel="삭제"
        danger
        onClose={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) await app.deleteStory(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />
    </div>
  )
}

function emptyStory(): TmiStory {
  return {
    id: '',
    authorName: '',
    story: '',
    enabled: true,
    isSample: false,
    createdAt: 0,
    updatedAt: 0,
  }
}

function StoryEditor({
  story,
  onClose,
  onSave,
}: {
  story: TmiStory | null
  onClose: () => void
  onSave: (story: TmiStory) => Promise<void>
}) {
  const [draft, setDraft] = useState<TmiStory | null>(story)

  useEffect(() => {
    setDraft(story)
  }, [story])

  return (
    <Modal open={Boolean(story)} title={story?.id ? '사연 수정' : '사연 등록'} onClose={onClose}>
      {draft ? (
        <div className="space-y-3">
          <label className="block">
            주인공 이름
            <input className="mt-1 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2" value={draft.authorName} onChange={(e) => setDraft({ ...draft, authorName: e.target.value })} />
          </label>
          <label className="block">
            올해의 사연
            <textarea className="mt-1 h-40 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2" value={draft.story} onChange={(e) => setDraft({ ...draft, story: e.target.value })} />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })} />
            사용 여부
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose}>
              취소
            </Button>
            <Button
              onClick={() => {
                if (!draft.authorName.trim() || !draft.story.trim()) return
                void onSave(draft)
              }}
            >
              저장
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
