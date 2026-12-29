import { useState, type ReactNode } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { ConfirmModal } from '../components/ui/ConfirmModal'
import { DEFAULT_SETTINGS } from '../store/defaults'
import { useAppData } from '../store/AppContext'
import { CATEGORIES, DIFFICULTIES, type GameMode, type GameSettings, type MusicOutput, type MusicSpeedOrder, type PhotoRevealMode } from '../types'

export function SettingsPage() {
  const { settings, saveSettings, resetAllData, resetScores } = useAppData()
  const [draft, setDraft] = useState<GameSettings>(settings)
  const [saved, setSaved] = useState(false)
  const [confirmAll, setConfirmAll] = useState(false)
  const [confirmScore, setConfirmScore] = useState(false)

  const set = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setSaved(false)
  }

  return (
    <div className="flex h-screen flex-col bg-ink">
      <PageHeader title="게임 설정" subtitle="파티 이름, 제한 시간, 점수 규칙을 변경할 수 있습니다." />
      <div className="min-h-0 flex-1 overflow-auto px-8 py-6">
        <div className="grid grid-cols-2 gap-6">
          <Field label="파티 타이틀">
            <input className="input" value={draft.partyTitle} onChange={(e) => set('partyTitle', e.target.value)} />
          </Field>
          <Field label="하단 문구">
            <input className="input" value={draft.partySubtitle} onChange={(e) => set('partySubtitle', e.target.value)} />
          </Field>
          <Field label="게임 모드">
            <select className="input" value={draft.gameMode} onChange={(e) => set('gameMode', e.target.value as GameMode)}>
              <option value="normal">일반 모드</option>
              <option value="relay">릴레이 모드</option>
              <option value="speed">스피드 모드</option>
            </select>
          </Field>
          <Field label="문제당 제한 시간(초)">
            <input className="input" type="number" min={1} value={draft.timePerQuestion} onChange={(e) => set('timePerQuestion', Number(e.target.value))} />
          </Field>
          <Field label="라운드당 문제 개수">
            <input className="input" type="number" min={1} value={draft.questionsPerRound} onChange={(e) => set('questionsPerRound', Number(e.target.value))} />
          </Field>
          <Field label="팀별 참가 인원">
            <input className="input" type="number" min={1} value={draft.membersPerTeam} onChange={(e) => set('membersPerTeam', Number(e.target.value))} />
          </Field>
          <Field label="전체 라운드 개수">
            <input className="input" type="number" min={1} value={draft.totalRounds} onChange={(e) => set('totalRounds', Number(e.target.value))} />
          </Field>
          <Field label="정답 획득 점수">
            <input className="input" type="number" value={draft.correctScore} onChange={(e) => set('correctScore', Number(e.target.value))} />
          </Field>
          <Field label="오답 차감 점수">
            <input className="input" type="number" min={0} value={draft.wrongPenalty} onChange={(e) => set('wrongPenalty', Number(e.target.value))} />
          </Field>
          <Field label="패스 허용 횟수">
            <input className="input" type="number" min={0} value={draft.passLimit} onChange={(e) => set('passLimit', Number(e.target.value))} />
          </Field>
          <Field label="연속 정답 보너스 점수">
            <input className="input" type="number" min={0} value={draft.streakBonus} onChange={(e) => set('streakBonus', Number(e.target.value))} />
          </Field>
          <Field label="릴레이 성공 조건(연속 정답)">
            <input className="input" type="number" min={1} value={draft.relaySuccessCount} onChange={(e) => set('relaySuccessCount', Number(e.target.value))} />
          </Field>
          <Field label="스피드 모드 제한 시간(초)">
            <select className="input" value={draft.speedDuration} onChange={(e) => set('speedDuration', Number(e.target.value))}>
              <option value={30}>30초</option>
              <option value={60}>60초</option>
              <option value={90}>90초</option>
            </select>
          </Field>
          <Field label="자동 다음 문제 대기 시간(초)">
            <input className="input" type="number" min={0.5} step={0.5} value={draft.autoNextDelay} onChange={(e) => set('autoNextDelay', Number(e.target.value))} />
          </Field>
          <Field label="효과음 볼륨">
            <input className="input" type="range" min={0} max={1} step={0.05} value={draft.soundVolume} onChange={(e) => set('soundVolume', Number(e.target.value))} />
          </Field>
          <Field label="사진 공개 방식">
            <select className="input" value={draft.photoRevealMode} onChange={(e) => set('photoRevealMode', e.target.value as PhotoRevealMode)}>
              <option value="off">바로 전체 공개</option>
              <option value="mosaic">모자이크 단계 공개</option>
              <option value="partial">부분 확대 단계 공개</option>
              <option value="mosaicPartial">모자이크 + 부분 공개</option>
            </select>
          </Field>
          <Field label="사진 공개 단계 수">
            <input className="input" type="number" min={2} max={8} value={draft.photoRevealStages} onChange={(e) => set('photoRevealStages', Number(e.target.value))} />
          </Field>
          <Field label="음악 문제당 제한 시간(초)">
            <input className="input" type="number" min={8} value={draft.musicTimePerQuestion} onChange={(e) => set('musicTimePerQuestion', Number(e.target.value))} />
          </Field>
          <Field label="음악 라운드당 문제 개수">
            <input className="input" type="number" min={1} value={draft.musicQuestionsPerRound} onChange={(e) => set('musicQuestionsPerRound', Number(e.target.value))} />
          </Field>
          <Field label="음악 배속 순서">
            <select className="input" value={draft.musicSpeedOrder} onChange={(e) => set('musicSpeedOrder', e.target.value as MusicSpeedOrder)}>
              <option value="up">2배속 → 4배속 → 8배속 → 16배속</option>
              <option value="down">16배속 → 8배속 → 4배속 → 2배속</option>
            </select>
          </Field>
          <Field label="음악 재생 화면">
            <select className="input" value={draft.musicOutput} onChange={(e) => set('musicOutput', e.target.value as MusicOutput)}>
              <option value="host">사회자 화면에서 재생</option>
              <option value="audience">관객 화면에서 재생</option>
            </select>
          </Field>
          <Field label="음악 볼륨">
            <input className="input" type="range" min={0} max={1} step={0.05} value={draft.musicVolume} onChange={(e) => set('musicVolume', Number(e.target.value))} />
          </Field>
          <Field label="TMI 출제 사연 수 (0이면 전체)">
            <input className="input" type="number" min={0} value={draft.tmiStoryCount} onChange={(e) => set('tmiStoryCount', Number(e.target.value))} />
          </Field>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <Toggle label="문제 랜덤 출제" checked={draft.randomOrder} onChange={(v) => set('randomOrder', v)} />
          <Toggle label="동일 인물 중복 출제 허용" checked={draft.allowDuplicates} onChange={(v) => set('allowDuplicates', v)} />
          <Toggle label="정답 공개" checked={draft.revealAnswer} onChange={(v) => set('revealAnswer', v)} />
          <Toggle label="자동 다음 문제 이동" checked={draft.autoNext} onChange={(v) => set('autoNext', v)} />
          <Toggle label="효과음 사용" checked={draft.soundEnabled} onChange={(v) => set('soundEnabled', v)} />
          <Toggle label="배경음악 사용" checked={draft.bgmEnabled} onChange={(v) => set('bgmEnabled', v)} />
          <Toggle label="사진 자동 단계 공개" checked={draft.photoRevealAuto} onChange={(v) => set('photoRevealAuto', v)} />
          <Toggle label="음악 배속 자동 변경" checked={draft.musicSpeedAuto} onChange={(v) => set('musicSpeedAuto', v)} />
          <Toggle label="TMI 사연 랜덤 출제" checked={draft.tmiRandomOrder} onChange={(v) => set('tmiRandomOrder', v)} />
        </div>

        <div className="mt-6">
          <p className="mb-2 text-gold">출제 카테고리</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <label key={category} className="rounded-full border border-gold/30 px-3 py-1">
                <input
                  className="mr-2"
                  type="checkbox"
                  checked={draft.categories.includes(category)}
                  onChange={(e) =>
                    set(
                      'categories',
                      e.target.checked ? [...draft.categories, category] : draft.categories.filter((item) => item !== category),
                    )
                  }
                />
                {category}
              </label>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-gold">출제 난이도</p>
          <div className="flex gap-3">
            {DIFFICULTIES.map((difficulty) => (
              <label key={difficulty} className="rounded-full border border-gold/30 px-3 py-1">
                <input
                  className="mr-2"
                  type="checkbox"
                  checked={draft.difficulties.includes(difficulty)}
                  onChange={(e) =>
                    set(
                      'difficulties',
                      e.target.checked
                        ? [...draft.difficulties, difficulty]
                        : draft.difficulties.filter((item) => item !== difficulty),
                    )
                  }
                />
                {difficulty}
              </label>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            onClick={async () => {
              await saveSettings(draft)
              setSaved(true)
            }}
          >
            설정 저장
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setDraft(DEFAULT_SETTINGS)
              setSaved(false)
            }}
          >
            기본값으로 되돌리기
          </Button>
          <Button variant="ghost" onClick={() => setConfirmScore(true)}>
            현재 게임 점수 초기화
          </Button>
          <Button variant="danger" onClick={() => setConfirmAll(true)}>
            전체 데이터 초기화
          </Button>
          {saved ? <p className="self-center text-gold">저장했습니다.</p> : null}
        </div>
      </div>
      <style>{`.input{width:100%;border:1px solid rgba(212,175,55,.25);background:#070707;border-radius:12px;padding:10px 12px;}`}</style>
      <ConfirmModal
        open={confirmScore}
        title="점수 초기화"
        message="현재 게임 점수와 진행 상태만 초기화합니다."
        onClose={() => setConfirmScore(false)}
        onConfirm={() => {
          void resetScores()
          setConfirmScore(false)
        }}
      />
      <ConfirmModal
        open={confirmAll}
        title="전체 데이터 초기화"
        message="인물, 사진, 음악, 사연, 팀, 설정, 결과가 모두 삭제됩니다. 계속할까요?"
        danger
        confirmLabel="전체 초기화"
        onClose={() => setConfirmAll(false)}
        onConfirm={() => {
          void resetAllData()
          setConfirmAll(false)
        }}
      />
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-gold">{label}</span>
      {children}
    </label>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center justify-between rounded-xl border border-gold/20 bg-panel px-4 py-3">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}
