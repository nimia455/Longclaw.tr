import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Calendar,
  Code2,
  Mail,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { LongclawLogo } from './Icons';
import { Language } from '../lib/i18n';
import { EDITORIAL_EASE, LIQUID_EASE, LIQUID_MORPH, LIQUID_SPRING } from '../lib/motion';

interface DemoConversation {
  q: string;
  a: string;
}

interface HeroChatShowcaseProps {
  conversations: DemoConversation[];
  badgeLabel: string;
  lang: Language;
  onTryLongclaw: () => void;
  className?: string;
}

type TypeStage = 'idle' | 'typing-q' | 'thinking' | 'typing-a' | 'done';

/**
 * Miniature interactive stopwatch embedded inside Demo #2
 * so landing-page visitors can test live preview in place.
 */
function MiniLiveTimer({ lang }: { lang: Language }) {
  const prefersReducedMotion = useReducedMotion();
  const [running, setRunning] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(14200);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedMs((prev) => prev + 100);
    }, 100);
    return () => window.clearInterval(id);
  }, [running]);

  const totalSec = Math.floor(elapsedMs / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  const tenths = Math.floor((elapsedMs % 1000) / 100);

  return (
    <div className="mt-4 border-t border-[var(--bd)] pt-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--mut)] tracking-tight shrink-0">
          <Code2 className="w-3.5 h-3.5 text-[var(--tx)]" />
          <span className="hidden sm:inline">{lang === 'tr' ? 'Önizleme' : 'Preview'}</span>
        </span>
        <span className="text-lg sm:text-xl font-semibold tracking-tight tabular-nums text-[var(--tx)]">
          {mins}:{secs}
          <span className="text-[var(--mut)]">.{tenths}</span>
        </span>

        {/* Crisp live cadence bars when running */}
        <span className="hidden sm:inline-flex items-end gap-[2.5px] h-3.5 ml-1" aria-hidden="true">
          {[0.45, 0.9, 0.65, 1].map((mult, idx) => (
            <motion.span
              key={idx}
              animate={
                running && !prefersReducedMotion
                  ? { scaleY: [0.28, mult, 0.35] }
                  : { scaleY: 0.28 }
              }
              transition={
                running
                  ? {
                      repeat: Infinity,
                      duration: 0.72 + idx * 0.12,
                      ease: 'easeInOut',
                    }
                  : { duration: 0.2 }
              }
              className="w-[2px] h-full rounded-full bg-[var(--tx)] origin-bottom"
            />
          ))}
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--tx)] text-[var(--bg)] text-[11px] font-medium hover:opacity-88 active:scale-95 transition-all cursor-pointer"
        >
          {running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
          <span>
            {running
              ? lang === 'tr'
                ? 'Duraklat'
                : 'Pause'
              : lang === 'tr'
                ? 'Başlat'
                : 'Start'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setElapsedMs(0);
          }}
          aria-label={lang === 'tr' ? 'Sıfırla' : 'Reset'}
          className="w-7 h-7 rounded-full border border-[var(--bd)] text-[var(--mut)] hover:text-[var(--tx)] hover:bg-[var(--surf)] flex items-center justify-center transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

/**
 * Self-drawing crisp check icon for Hero Chat artifacts (pure monochrome)
 */
function AnimatedMiniTick({ delay = 0 }: { delay?: number }) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <svg className="w-3.5 h-3.5 text-[var(--tx)] shrink-0" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <motion.path
        d="M2.6 7.4L5.6 10.4L11.4 3.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.34, delay, ease: LIQUID_EASE }}
      />
    </svg>
  );
}

export function HeroChatShowcase({
  conversations,
  badgeLabel,
  lang,
  onTryLongclaw,
  className = 'w-full',
}: HeroChatShowcaseProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(containerRef, { amount: 0.12 });
  const safeCount = Math.max(1, conversations.length);

  const [activeIdx, setActiveIdx] = useState(0);
  const [stage, setStage] = useState<TypeStage>(prefersReducedMotion ? 'done' : 'idle');
  const [typedQ, setTypedQ] = useState('');
  const [typedA, setTypedA] = useState('');
  const [isPaused, setIsPaused] = useState(false);

  const isPausedRef = useRef(isPaused || !isInView);
  isPausedRef.current = isPaused || !isInView;

  const currentIdx = activeIdx % safeCount;
  const currentConv = conversations[currentIdx] || { q: '', a: '' };

  const scenarios =
    lang === 'tr'
      ? [
          {
            label: 'E-posta',
            sidebarTitle: 'Günlük Notlar',
            thinking: 'Son notlar derleniyor…',
            route: 'Clawing 1.3 Pro',
            Icon: Mail,
          },
          {
            label: 'Canlı kod',
            sidebarTitle: 'Canlı Kronometre',
            thinking: 'Canlı önizleme oluşturuluyor…',
            route: 'UltraCode 1.1',
            Icon: Code2,
          },
          {
            label: '/takvim',
            sidebarTitle: 'Ekip Takvimi',
            thinking: 'Takvim kaydı ekleniyor…',
            route: 'Clawing 1.3 Low',
            Icon: Calendar,
          },
        ]
      : [
          {
            label: 'Inbox',
            sidebarTitle: 'Daily Notes',
            thinking: 'Summarizing project notes…',
            route: 'Clawing 1.3 Pro',
            Icon: Mail,
          },
          {
            label: 'Live code',
            sidebarTitle: 'Live Timer',
            thinking: 'Building interactive preview…',
            route: 'UltraCode 1.1',
            Icon: Code2,
          },
          {
            label: '/calendar',
            sidebarTitle: 'Team Calendar',
            thinking: 'Scheduling on Calendar…',
            route: 'Clawing 1.3 Low',
            Icon: Calendar,
          },
        ];

  const activeMeta = scenarios[currentIdx % scenarios.length];
  const skeletonWidths = ['w-full', 'w-[78%]', 'w-[60%]'];

  useEffect(() => {
    let cancelled = false;
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, ms);
      });

    if (prefersReducedMotion) {
      setTypedQ(currentConv.q);
      setTypedA(currentConv.a);
      setStage('done');
      return;
    }

    if (!isInView) {
      return;
    }

    const runSequence = async () => {
      // Stage 0: Classic minimalist blinking vertical cursor on clean canvas
      setStage('idle');
      setTypedQ('');
      setTypedA('');
      await sleep(420);
      if (cancelled) return;

      // Stage 1: Crisp character-by-character typewriter for the user's question
      setStage('typing-q');
      for (let i = 1; i <= currentConv.q.length; i++) {
        if (cancelled) return;
        setTypedQ(currentConv.q.slice(0, i));
        const ch = currentConv.q[i - 1];
        await sleep(ch === ' ' ? 20 : 30);
      }

      // Stage 2: Brief calm thinking pause
      await sleep(320);
      if (cancelled) return;
      setStage('thinking');
      await sleep(680);
      if (cancelled) return;

      // Stage 3: Smooth character-by-character typewriter for Longclaw's reply
      setStage('typing-a');
      for (let i = 1; i <= currentConv.a.length; i++) {
        if (cancelled) return;
        setTypedA(currentConv.a.slice(0, i));
        const ch = currentConv.a[i - 1];
        const delay = /[.!?…]/.test(ch) ? 72 : /[,;:]/.test(ch) ? 42 : 17;
        await sleep(delay);
      }

      if (cancelled) return;
      setStage('done');

      // Stage 4: Calm dwell (pauses automatically while hovered so visitors can interact)
      let waited = 0;
      const targetDwell = 4800;
      while (waited < targetDwell) {
        await sleep(200);
        if (cancelled) return;
        if (!isPausedRef.current) {
          waited += 200;
        }
      }

      if (!cancelled) {
        setActiveIdx((prev) => (prev + 1) % safeCount);
      }
    };

    void runSequence();

    return () => {
      cancelled = true;
    };
  }, [currentIdx, lang, prefersReducedMotion, isInView, currentConv.q, currentConv.a, safeCount]);

  // Format slash command prefix cleanly (zero-pill typography)
  const renderPromptText = (text: string) => {
    const match = text.match(/^(\/[a-zA-ZçğıöşüÇĞİÖŞÜ0-9_-]+)(.*)$/);
    if (!match) return text;
    return (
      <>
        <span className="font-semibold underline underline-offset-4 decoration-[var(--tx)]/45">
          {match[1]}
        </span>
        <span>{match[2]}</span>
      </>
    );
  };

  const caretEl = (
    <span
      className="inline-block w-[1.5px] h-[1.08em] bg-[var(--tx)] align-[-0.16em] ml-[1px] animate-[blink_0.95s_steps(1)_infinite]"
      aria-hidden="true"
    />
  );

  return (
    <motion.div
      ref={containerRef}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.58, delay: 0.16, ease: EDITORIAL_EASE }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`${className} text-left rounded-[20px] bg-[var(--card)] border border-[var(--tx)]/70 dark:border-[var(--bd)] shadow-[0_6px_0_0_rgba(0,0,0,0.08),0_24px_56px_-26px_rgba(0,0,0,0.16)] dark:shadow-[0_6px_0_0_rgba(255,255,255,0.05),0_28px_68px_-24px_rgba(0,0,0,0.82)] overflow-hidden`}
    >
      {/* Classic Minimalist Window Bar: Monochrome Dots + Longclaw + Interactive Scenario Tabs */}
      <div className="px-4 sm:px-5 h-11 border-b border-[var(--bd)] bg-[var(--card)] flex items-center justify-between gap-3 select-none">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--mut)]/28" />
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--mut)]/28" />
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--mut)]/28" />
          </div>
          <span className="text-[12px] sm:text-[12.5px] font-medium text-[var(--mut)] tracking-tight truncate">
            {badgeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 h-full shrink-0">
          {conversations.map((_, idx) => {
            const meta = scenarios[idx % scenarios.length];
            const Icon = meta.Icon;
            const active = currentIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                title={meta.label}
                aria-label={meta.label}
                onClick={() => setActiveIdx(idx)}
                className={`relative h-full inline-flex items-center gap-1.5 px-1.5 sm:px-0 text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[var(--tx)] font-semibold'
                    : 'text-[var(--mut)] hover:text-[var(--tx)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0" />
                <span className="hidden sm:inline">{meta.label}</span>
                {active && (
                  <motion.span
                    layoutId="hero-chat-scenario-pill"
                    transition={LIQUID_MORPH}
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--tx)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Classic 2-Column Window Interior */}
      <div className="flex min-h-[320px] sm:min-h-[360px]">
        {/* Left Classic Monochrome Sidebar */}
        <aside
          aria-label={lang === 'tr' ? 'Örnek sohbetler' : 'Sample chats'}
          className="hidden md:flex md:w-[214px] shrink-0 flex-col gap-2.5 p-3.5 bg-[var(--surf)] border-r border-[var(--bd)]"
        >
          {conversations.map((_, idx) => {
            const meta = scenarios[idx % scenarios.length];
            const active = currentIdx === idx;
            if (active) {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className="w-full text-left px-3.5 py-2 rounded-lg bg-[var(--tx)] text-[var(--bg)] text-[12.5px] font-medium truncate cursor-pointer transition-opacity hover:opacity-92"
                >
                  {meta.sidebarTitle}
                </button>
              );
            }
            const widthClass = skeletonWidths[idx % skeletonWidths.length];
            return (
              <button
                key={idx}
                type="button"
                title={meta.sidebarTitle}
                aria-label={meta.sidebarTitle}
                onClick={() => setActiveIdx(idx)}
                className={`${widthClass} h-7 rounded-lg bg-[var(--bd)]/55 hover:bg-[var(--bd)]/90 transition-colors cursor-pointer`}
              />
            );
          })}
          {/* Extra quiet skeleton line for the signature minimalist balance */}
          <div className="w-[54%] h-7 rounded-lg bg-[var(--bd)]/40" aria-hidden="true" />
        </aside>

        {/* Right Interactive Chat Stage with Classic Typewriter Animation */}
        <div className="flex-1 min-w-0 bg-[var(--card)] px-5 sm:px-7 pt-6 pb-4 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {/* Top-left Typewriter User Prompt */}
            <div className="text-[15px] sm:text-[16px] font-medium leading-[1.6] text-[var(--tx)] min-h-[1.6em]">
              {renderPromptText(typedQ)}
              {(stage === 'idle' || stage === 'typing-q') && caretEl}
            </div>

            {/* Longclaw Reply Area */}
            <AnimatePresence mode="wait">
              {stage !== 'idle' && stage !== 'typing-q' && (
                <motion.div
                  key={`${lang}-reply-${currentIdx}`}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                  className="pt-4 border-t border-[var(--bd)]/65 flex items-start gap-3"
                >
                  <div className="w-7 h-7 rounded-lg bg-[var(--surf)] flex items-center justify-center shrink-0 mt-0.5">
                    <LongclawLogo className="w-[15px] h-[15px] text-[var(--tx)]" />
                  </div>

                  <div className="flex-1 min-w-0">
                    {stage === 'thinking' ? (
                      <div className="py-1.5 flex items-center gap-2.5 text-xs text-[var(--mut)]">
                        <span className="inline-flex items-center gap-1" aria-hidden="true">
                          {[0, 1, 2].map((dot) => (
                            <motion.span
                              key={dot}
                              animate={prefersReducedMotion ? undefined : { opacity: [0.25, 0.95, 0.25] }}
                              transition={{
                                duration: 0.9,
                                repeat: Infinity,
                                delay: dot * 0.16,
                                ease: 'easeInOut',
                              }}
                              className="w-1.5 h-1.5 rounded-full bg-[var(--tx)]"
                            />
                          ))}
                        </span>
                        <span className="font-medium text-[var(--tx)]/80">{activeMeta.thinking}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeMeta.route}</span>
                      </div>
                    ) : (
                      <div>
                        {/* Classic Character-by-Character Typewriter Reply */}
                        <p className="text-[14.5px] sm:text-[15px] leading-[1.72] text-[var(--tx)]/88">
                          {typedA}
                          {stage === 'typing-a' && caretEl}
                        </p>

                        {/* Interactive Contextual Micro-Artifact once typing completes */}
                        <AnimatePresence>
                          {stage === 'done' && (
                            <motion.div
                              key={`artifact-${currentIdx}`}
                              initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.985 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4 }}
                              transition={LIQUID_SPRING}
                            >
                              {currentIdx === 0 && (
                                <div className="mt-4 pt-3.5 border-t border-[var(--bd)]/75 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--tx)]/88">
                                  {(lang === 'tr'
                                    ? ['Perşembe 14:00', 'Bütçe onaylı', 'Metin onayı bekleniyor']
                                    : ['Thu 14:00 review', 'Budget approved', 'Copy sign-off']
                                  ).map((item, idx) => (
                                    <motion.span
                                      key={item}
                                      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      transition={{
                                        duration: 0.24,
                                        delay: idx * 0.07,
                                        ease: EDITORIAL_EASE,
                                      }}
                                      className="inline-flex items-center gap-1.5 font-medium"
                                    >
                                      <AnimatedMiniTick delay={idx * 0.07 + 0.05} />
                                      <span>{item}</span>
                                    </motion.span>
                                  ))}
                                </div>
                              )}

                              {currentIdx === 1 && <MiniLiveTimer lang={lang} />}

                              {currentIdx === 2 && (
                                <div className="mt-4 pt-3.5 border-t border-[var(--bd)] flex items-center justify-between gap-3">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <Calendar className="w-4 h-4 text-[var(--tx)] shrink-0" />
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-[var(--tx)] truncate">
                                        {lang === 'tr' ? 'Ekip Toplantısı' : 'Team Call'}
                                      </p>
                                      <p className="text-[11.5px] text-[var(--mut)] tabular-nums">
                                        {lang === 'tr'
                                          ? 'Yarın · 10:00 – 11:00'
                                          : 'Tomorrow · 10:00 – 11:00'}
                                      </p>
                                    </div>
                                  </div>
                                  <span className="inline-flex items-center gap-1.5 text-[var(--tx)] text-xs font-medium shrink-0">
                                    <AnimatedMiniTick delay={0.08} />
                                    <span>{lang === 'tr' ? 'Onaylandı' : 'Approved'}</span>
                                  </span>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive Bottom Composer Strip */}
          <div className="pt-2">
            <button
              type="button"
              onClick={onTryLongclaw}
              className="w-full flex items-center justify-between gap-3 pl-4 pr-2 py-2.5 rounded-2xl bg-[var(--bg)]/85 border border-[var(--bd)]/85 hover:border-[var(--tx)]/30 transition-colors text-left cursor-pointer group"
            >
              <span className="text-xs sm:text-[13.5px] truncate min-w-0 flex-1 text-[var(--mut)] group-hover:text-[var(--tx)]/85 transition-colors">
                {lang === 'tr'
                  ? 'Longclaw’a bir şey sor veya / komutunu dene…'
                  : 'Ask Longclaw anything or try a / command…'}
              </span>

              <span
                className="w-7.5 h-7.5 rounded-full bg-[var(--surf)] text-[var(--tx)] group-hover:bg-[var(--tx)] group-hover:text-[var(--bg)] flex items-center justify-center transition-colors shrink-0"
                aria-hidden="true"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
