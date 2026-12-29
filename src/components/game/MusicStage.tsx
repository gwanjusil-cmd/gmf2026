import { AnimatePresence, motion } from 'framer-motion'
import type { MusicAudienceView } from '../../types'
import { formatTimer } from '../../utils/time'
import { speedLabel } from '../../utils/musicSpeed'
import { Fireworks } from './Fireworks'

export function MusicStage({ view }: { view: MusicAudienceView }) {
  const urgent = view.remainingMs <= 1000 && view.phase === 'playing'
  const overlay =
    view.phase === 'countdown'
      ? String(view.countdownValue)
      : view.lastResult === 'correct'
        ? 'CORRECT'
        : view.lastResult === 'wrong'
          ? 'WRONG'
          : view.lastResult === 'pass'
            ? 'PASS'
            : view.lastResult === 'timeout'
              ? 'TIME OVER'
              : null
  const overlayColor =
    view.lastResult === 'correct'
      ? 'bg-emerald-500/35'
      : view.lastResult === 'wrong' || view.lastResult === 'timeout'
        ? 'bg-crimson/40'
        : view.lastResult === 'pass'
          ? 'bg-gold/25'
          : 'bg-black/35'
  const currentSpeed = view.speeds[view.speedStage] ?? view.playbackRate

  return (
    <motion.div className="stage-shell relative h-full w-full bg-ink text-ivory">
      <Fireworks active={view.phase === 'finished' && view.winnerNames.length > 0} />
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between px-10 pt-8">
        <div>
          <p className="text-xl tracking-[0.3em] text-gold">{view.partyTitle}</p>
          <p className="mt-2 text-5xl font-black" style={{ color: view.teamColor }}>
            {view.teamName || '팀 대기'}
          </p>
        </div>
        <div className="text-center">
          <p className="text-lg text-muted">남은 시간</p>
          <p className={`font-display text-8xl font-bold ${urgent ? 'text-crimson' : 'text-gold'}`}>{formatTimer(view.remainingMs)}</p>
        </div>
        <div className="text-right">
          <p className="text-xl text-muted">문제 {view.questionNumber}</p>
          <p className="mt-2 text-5xl font-black text-ivory">{view.teamScore}점</p>
          <p className="mt-2 text-2xl text-gold">연속 정답 {view.streak}</p>
        </div>
      </div>

      <div className="flex h-full items-center justify-center px-16 pb-16 pt-36">
        {view.phase === 'finished' ? (
          <div className="text-center">
            <p className="text-2xl tracking-[0.4em] text-gold">FINAL RESULT</p>
            <h2 className="mt-4 font-display text-7xl text-ivory">우승</h2>
            <p className="mt-6 text-6xl font-black text-gold">{view.winnerNames.join(', ') || '결과 집계 중'}</p>
          </div>
        ) : view.phase === 'ready' || view.phase === 'idle' || view.phase === 'countdown' ? (
          <div className="text-center">
            {view.phase === 'countdown' ? null : (
              <>
                <p className="font-display text-7xl text-gold">MUSIC SPEED QUIZ</p>
                <p className="mt-6 text-3xl text-ivory/80">사회자가 시작하면 음악이 나옵니다</p>
              </>
            )}
          </div>
        ) : (
          <div className="flex w-full max-w-5xl flex-col items-center">
            <p className="text-2xl tracking-[0.4em] text-gold">이 노래는?</p>
            <p className="mt-4 font-display text-[9rem] font-black leading-none text-ivory">{currentSpeed}</p>
            <p className="mt-2 text-5xl font-black text-gold">배속</p>
            <div className="mt-10 flex gap-4">
              {view.speeds.map((speed, index) => (
                <div
                  key={`${speed}-${index}`}
                  className={`rounded-2xl border px-6 py-3 text-3xl font-black ${
                    index === view.speedStage ? 'border-gold bg-gold text-ink' : 'border-gold/30 text-ivory/70'
                  }`}
                >
                  {speedLabel(speed)}
                </div>
              ))}
            </div>
            <div className="mt-10 flex h-24 items-end gap-2">
              {Array.from({ length: 18 }, (_, index) => (
                <span
                  key={index}
                  className="music-bar w-3 rounded-full bg-gold"
                  style={{ animationDelay: `${index * 0.08}s`, height: `${28 + ((index * 17) % 60)}%` }}
                />
              ))}
            </div>
            {view.phase === 'playing' ? (
              <p className="mt-6 text-2xl tracking-[0.2em] text-gold">
                {view.speedStage + 1} / {view.speeds.length} 단계
              </p>
            ) : null}
          </div>
        )}
      </div>

      {view.revealedTitle ? (
        <div className="absolute inset-x-0 bottom-10 z-10 text-center">
          <p className="text-2xl text-muted">정답</p>
          <p className="text-6xl font-black text-ivory">{view.revealedTitle}</p>
          {view.revealedArtist ? <p className="mt-2 text-3xl text-gold">{view.revealedArtist}</p> : null}
        </div>
      ) : null}

      <AnimatePresence>
        {overlay ? (
          <motion.div className={`absolute inset-0 z-30 flex items-center justify-center ${overlayColor}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.p className="font-display text-[9rem] font-black tracking-widest text-ivory drop-shadow-2xl" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              {overlay}
            </motion.p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {view.showScoreboard ? (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80">
          <div className="w-[720px] rounded-3xl border border-gold/40 bg-panel p-10">
            <h3 className="mb-6 text-center text-4xl font-bold text-gold">점수판</h3>
            <div className="space-y-4">
              {view.teams.map((team) => (
                <div key={team.id} className="flex items-center justify-between text-3xl">
                  <span style={{ color: team.color }}>{team.name}</span>
                  <span>{team.score}점</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {view.phase === 'paused' ? (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70">
          <p className="font-display text-7xl text-gold">일시정지</p>
        </div>
      ) : null}
    </motion.div>
  )
}
