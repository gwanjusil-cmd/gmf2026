import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Fireworks } from '../components/game/Fireworks'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { useAppData } from '../store/AppContext'
import { downloadTextFile, resultsToCsv } from '../utils/csv'
import { getWinners, rankTeams } from '../utils/gameLogic'

export function ResultsPage() {
  const navigate = useNavigate()
  const { results, teams, game } = useAppData()
  const [selectedId, setSelectedId] = useState(results[0]?.id ?? '')
  const selected = results.find((item) => item.id === selectedId) ?? results[0]
  const liveRanked = useMemo(() => rankTeams(teams), [teams])
  const ranked = selected?.teams ?? (game?.phase === 'finished' ? liveRanked : liveRanked)
  const winners = selected ? selected.teams.filter((team) => selected.winnerIds.includes(team.id)) : getWinners(ranked)
  const isTie = winners.length > 1

  return (
    <div className="relative flex h-screen flex-col bg-ink">
      <Fireworks active={winners.length > 0} />
      <PageHeader title="게임 결과" subtitle="결과는 이 기기에 저장되며 CSV로 내보낼 수 있습니다." />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col px-8 py-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-lg text-gold">우승팀</p>
            <h2 className="text-5xl font-black text-gold">{winners.map((team) => team.name).join(', ') || '아직 결과가 없습니다'}</h2>
            {isTie ? <p className="mt-2 text-xl text-ivory">동점입니다. 공동 우승으로 표시되며 추가 문제를 진행할 수 있습니다.</p> : null}
          </div>
          <div className="flex gap-3">
            {isTie ? (
              <Button onClick={() => navigate(`${selected?.kind === 'music' ? '/music' : '/game'}?tie=${winners.map((team) => team.id).join(',')}`)}>추가 문제 진행</Button>
            ) : null}
            <Button
              variant="ghost"
              onClick={() => downloadTextFile('year-end-party-results.csv', `\uFEFF${resultsToCsv(results)}`, 'text/csv;charset=utf-8')}
            >
              CSV 내보내기
            </Button>
          </div>
        </div>

        <div className="mb-4 flex gap-2 overflow-auto">
          {results.map((result) => (
            <button
              key={result.id}
              className={`rounded-full border px-4 py-2 ${selected?.id === result.id ? 'border-gold text-gold' : 'border-gold/20'}`}
              onClick={() => setSelectedId(result.id)}
            >
              {result.kind === 'music' ? '음악 배속' : result.kind === 'tmi' ? '올해의 TMI' : '인물 퀴즈'} · {new Date(result.playedAt).toLocaleString('ko-KR')}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-auto rounded-2xl border border-gold/20">
          <table className="w-full text-left text-lg">
            <thead className="bg-panel text-gold">
              <tr>
                <th className="px-4 py-3">순위</th>
                <th className="px-4 py-3">팀</th>
                <th className="px-4 py-3">점수</th>
                <th className="px-4 py-3">정답</th>
                <th className="px-4 py-3">오답</th>
                <th className="px-4 py-3">정답률</th>
                <th className="px-4 py-3">최다 연속 정답</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((team) => (
                <tr key={team.id} className={team.rank === 1 ? 'bg-gold/10 text-gold' : ''}>
                  <td className="px-4 py-3">{team.rank}</td>
                  <td className="px-4 py-3" style={{ color: team.color }}>
                    {team.name}
                  </td>
                  <td className="px-4 py-3">{team.score}</td>
                  <td className="px-4 py-3">{team.correct}</td>
                  <td className="px-4 py-3">{team.wrong}</td>
                  <td className="px-4 py-3">{team.accuracy.toFixed(1)}%</td>
                  <td className="px-4 py-3">{team.maxStreak}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
