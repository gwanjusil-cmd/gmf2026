import { useState, type FormEvent, type ReactNode } from 'react'
import { PageHeader } from '../layout/PageHeader'
import { Button } from '../ui/Button'
import { useAppData } from '../../store/AppContext'

export function HostStoryGate({ children, title }: { children: ReactNode; title: string }) {
  const app = useAppData()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (!app.firebaseEnabled) return children
  if (!app.hostReady) {
    return (
      <div className="flex h-screen items-center justify-center bg-ink text-2xl text-gold">
        사회자 로그인을 확인하는 중입니다...
      </div>
    )
  }
  if (app.hostEmail && app.storiesReady) return children
  if (app.hostEmail) {
    return (
      <div className="flex h-screen items-center justify-center bg-ink px-8 text-center text-2xl text-gold">
        사연을 불러오는 중입니다. 잠시 뒤에도 그대로면 Firebase 규칙을 확인해 주세요.
      </div>
    )
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await app.loginHost(email, password)
    } catch {
      setError('로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex h-screen flex-col bg-ink">
      <PageHeader title={title} subtitle="사연과 주인공 이름은 사회자만 볼 수 있습니다." />
      <div className="flex flex-1 items-center justify-center px-8">
        <form className="w-full max-w-md rounded-2xl border border-gold/30 bg-panel p-8" onSubmit={(event) => void submit(event)}>
          <p className="mb-6 text-lg text-ivory/90">Firebase에 저장된 사연을 보려면 사회자 계정으로 로그인해 주세요.</p>
          <label className="mb-4 block">
            <span className="mb-2 block text-gold">이메일</span>
            <input
              className="w-full rounded-xl border border-gold/20 bg-ink px-3 py-2"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="mb-4 block">
            <span className="mb-2 block text-gold">비밀번호</span>
            <input
              className="w-full rounded-xl border border-gold/20 bg-ink px-3 py-2"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error ? <p className="mb-4 text-crimson">{error}</p> : null}
          <Button className="w-full" type="submit" disabled={saving || !email.trim() || !password}>
            {saving ? '로그인 중...' : '사회자 로그인'}
          </Button>
        </form>
      </div>
    </div>
  )
}
