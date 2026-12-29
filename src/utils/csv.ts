import type { GameResult } from '../types'

export function resultsToCsv(results: GameResult[]): string {
  const header = [
    '경기ID',
    '일시',
    '게임',
    '모드',
    '순위',
    '팀명',
    '점수',
    '정답',
    '오답',
    '패스',
    '정답률',
    '최다연속정답',
    '우승여부',
  ]

  const rows = results.flatMap((result) =>
    result.teams.map((team) => [
      result.id,
      new Date(result.playedAt).toLocaleString('ko-KR'),
      result.kind === 'music' ? '음악 배속 퀴즈' : result.kind === 'tmi' ? '올해의 TMI 퀴즈' : '인물 퀴즈',
      modeLabel(result.mode),
      String(team.rank),
      team.name,
      String(team.score),
      String(team.correct),
      String(team.wrong),
      String(team.pass),
      `${team.accuracy.toFixed(1)}%`,
      String(team.maxStreak),
      result.winnerIds.includes(team.id) ? '우승' : '',
    ]),
  )

  return [header, ...rows]
    .map((cols) => cols.map(escapeCsv).join(','))
    .join('\n')
}

function modeLabel(mode: GameResult['mode']): string {
  if (mode === 'relay') return '릴레이 모드'
  if (mode === 'speed') return '스피드 모드'
  return '일반 모드'
}

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function downloadTextFile(fileName: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime })
  downloadBlob(fileName, blob)
}

export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
