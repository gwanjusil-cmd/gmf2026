import { useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { TEAM_COLORS } from '../store/defaults'
import { useAppData } from '../store/AppContext'
import { createId } from '../utils/id'

export function TeamsPage() {
  const { teams, saveTeams } = useAppData()
  const [confirmReset, setConfirmReset] = useState(false)

  const update = (id: string, patch: Partial<(typeof teams)[number]>) => {
    void saveTeams(teams.map((team) => (team.id === id ? { ...team, ...patch } : team)))
  }

  return (
    <div className="flex h-screen flex-col bg-ink">
      <PageHeader title="팀 관리" subtitle="팀은 1개부터 10개까지 등록할 수 있습니다." />
      <div className="flex items-center justify-between px-8 py-5">
        <p className="text-muted">현재 {teams.length}팀</p>
        <div className="flex gap-3">
          <Button
            disabled={teams.length >= 10}
            onClick={() =>
              void saveTeams([
                ...teams,
                {
                  id: createId(),
                  name: `${teams.length + 1}팀`,
                  color: TEAM_COLORS[teams.length % TEAM_COLORS.length],
                  score: 0,
                  correct: 0,
                  wrong: 0,
                  pass: 0,
                  streak: 0,
                  maxStreak: 0,
                },
              ])
            }
          >
            팀 추가
          </Button>
          <Button variant="ghost" onClick={() => setConfirmReset(true)}>
            점수 초기화
          </Button>
        </div>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-4 overflow-auto px-8 pb-8">
        {teams.map((team, index) => (
          <div key={team.id} className="rounded-2xl border border-gold/20 bg-panel p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-gold">{index + 1}번 팀</p>
              <Button
                variant="danger"
                className="px-3 py-2 text-sm"
                disabled={teams.length <= 1}
                onClick={() => void saveTeams(teams.filter((item) => item.id !== team.id))}
              >
                삭제
              </Button>
            </div>
            <label className="mb-3 block">
              팀 이름
              <input
                className="mt-1 w-full rounded-xl border border-gold/20 bg-ink px-3 py-2"
                value={team.name}
                onChange={(event) => update(team.id, { name: event.target.value })}
              />
            </label>
            <label className="mb-3 block">
              팀 컬러
              <input
                className="mt-1 h-12 w-full"
                type="color"
                value={team.color}
                onChange={(event) => update(team.id, { color: event.target.value })}
              />
            </label>
            <div className="grid grid-cols-4 gap-2 text-center">
              <Stat label="점수" value={team.score} />
              <Stat label="정답" value={team.correct} />
              <Stat label="오답" value={team.wrong} />
              <Stat label="패스" value={team.pass} />
            </div>
            <div className="mt-3 flex gap-2">
              <Button variant="ghost" className="px-3 py-2 text-sm" onClick={() => update(team.id, { score: team.score + 10 })}>
                +10
              </Button>
              <Button variant="ghost" className="px-3 py-2 text-sm" onClick={() => update(team.id, { score: team.score - 10 })}>
                -10
              </Button>
            </div>
          </div>
        ))}
      </div>
      <ConfirmModal
        open={confirmReset}
        title="점수 초기화"
        message="현재 게임 점수만 초기화합니다. 인물 데이터는 유지됩니다."
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          void saveTeams(
            teams.map((team) => ({ ...team, score: 0, correct: 0, wrong: 0, pass: 0, streak: 0, maxStreak: 0 })),
          )
          setConfirmReset(false)
        }}
      />
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-ink py-3">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  )
}
