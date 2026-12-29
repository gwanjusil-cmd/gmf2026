import { AnimatePresence, motion } from 'framer-motion'
import type { TmiAudienceView } from '../../types'
import { Fireworks } from './Fireworks'

export function TmiStage({ view }: { view: TmiAudienceView }) {
  const overlay = view.phase === 'countdown' ? String(view.countdownValue) : null

  return (
    <motion.div className="stage-shell relative h-full w-full bg-ink text-ivory">
      <Fireworks active={view.phase === 'finished'} />
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between px-10 pt-8">
        <div>
          <p className="text-xl tracking-[0.3em] text-gold">{view.partyTitle}</p>
          <p className="mt-2 text-4xl font-black text-ivory">올해의 TMI 퀴즈</p>
        </div>
        <div className="text-right">
          <p className="text-xl text-muted">사연 {view.questionNumber}</p>
          <p className="mt-2 text-3xl font-black text-gold">{view.totalQuestions}개 중</p>
        </div>
      </div>

      <div className="flex h-full items-center justify-center px-16 pb-16 pt-36">
        {view.phase === 'finished' ? (
          <div className="text-center">
            <p className="text-2xl tracking-[0.4em] text-gold">TMI QUIZ</p>
            <h2 className="mt-4 font-display text-7xl text-ivory">모든 사연 공개 완료</h2>
          </div>
        ) : view.phase === 'ready' || view.phase === 'idle' || view.phase === 'countdown' ? (
          <div className="text-center">
            {view.phase === 'countdown' ? null : (
              <>
                <p className="font-display text-7xl text-gold">WHOSE STORY?</p>
                <p className="mt-6 text-3xl text-ivory/80">사회자가 시작하면 사연이 공개됩니다</p>
              </>
            )}
          </div>
        ) : (
          <div className="flex w-full max-w-6xl flex-col items-center text-center">
            <p className="text-2xl tracking-[0.4em] text-gold">이 사연의 주인공은?</p>
            <p className="mt-10 text-5xl font-black leading-snug text-ivory">{view.storyText}</p>
          </div>
        )}
      </div>

      {view.revealedAuthor ? (
        <div className="absolute inset-x-0 bottom-10 z-10 text-center">
          <p className="text-2xl text-muted">주인공</p>
          <p className="text-6xl font-black text-gold">{view.revealedAuthor}</p>
        </div>
      ) : null}

      <AnimatePresence>
        {overlay ? (
          <motion.div className="absolute inset-0 z-30 flex items-center justify-center bg-black/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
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
