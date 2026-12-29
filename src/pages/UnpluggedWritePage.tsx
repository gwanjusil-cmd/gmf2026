import { useEffect, useState } from 'react'
import { useAppData } from '../store/AppContext'

const STORY_LIMIT = 180

export function UnpluggedWritePage() {
  const app = useAppData()
  const [authorName, setAuthorName] = useState('')
  const [story, setStory] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const previousBackground = document.body.style.background
    const previousTitle = document.title
    document.body.style.overflow = 'auto'
    document.body.style.background = '#3a2418'
    document.title = '카페 언플러그드 · 올해의 사연'
    return () => {
      document.body.style.overflow = previousOverflow
      document.body.style.background = previousBackground
      document.title = previousTitle
    }
  }, [])

  const submit = async () => {
    const name = authorName.trim()
    const text = story.trim()
    if (!name || !text) {
      setError('이름과 올해의 사연을 모두 적어 주세요.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await app.addStory({
        authorName: name,
        story: text,
        enabled: true,
        isSample: false,
      })
      setDone(true)
    } catch {
      setError('사연을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="unplugged-page">
      <div className="unplugged-glow" />
      <div className="unplugged-vinyl" aria-hidden="true" />
      <main className="unplugged-shell">
        <p className="unplugged-kicker">CAFE UNPLUGGED · HONGDAE</p>
        <h1 className="unplugged-title">카페 언플러그드</h1>
        <p className="unplugged-lead">따뜻한 우리 카페에서, 올해의 사연을 남겨 주세요.</p>

        {done ? (
          <section className="unplugged-card">
            <p className="unplugged-note-label">GUEST NOTE</p>
            <h2>사연이 노트에 남았습니다</h2>
            <p>게임에서는 사연만 먼저 공개됩니다. 이름은 사회자가 나중에 밝힙니다.</p>
            <button
              className="unplugged-button"
              type="button"
              onClick={() => {
                setAuthorName('')
                setStory('')
                setDone(false)
              }}
            >
              다른 사연 남기기
            </button>
          </section>
        ) : (
          <section className="unplugged-card">
            <p className="unplugged-note-label">올해의 TMI</p>
            <label className="unplugged-field">
              이름
              <input
                value={authorName}
                maxLength={20}
                placeholder="게임에서 공개될 이름"
                onChange={(event) => setAuthorName(event.target.value)}
              />
            </label>
            <label className="unplugged-field">
              올해의 사연
              <textarea
                value={story}
                maxLength={STORY_LIMIT}
                placeholder="올해 나에게 있었던 재미있거나 특별한 일을 적어 주세요."
                onChange={(event) => setStory(event.target.value)}
              />
            </label>
            <p className="unplugged-count">
              {story.trim().length} / {STORY_LIMIT}
            </p>
            {error ? <p className="unplugged-error">{error}</p> : null}
            <button className="unplugged-button" type="button" disabled={saving} onClick={() => void submit()}>
              {saving ? '남기는 중...' : '사연 남기기'}
            </button>
            <p className="unplugged-hint">
              {app.firebaseEnabled
                ? '다른 사람의 사연은 보이지 않습니다. 이름은 게임 중에 숨겨집니다. 사연은 파티 Firebase에 저장됩니다.'
                : '다른 사람의 사연은 보이지 않습니다. 이름은 게임 중에 숨겨집니다.'}
            </p>
          </section>
        )}
      </main>
    </div>
  )
}
