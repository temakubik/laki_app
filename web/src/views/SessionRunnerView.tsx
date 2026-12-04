import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActiveSessionConfig, MasteryStatus } from '../types/domain';
import { useApp } from '../store/AppContext';
import {
  computeSuccessRate,
  getPetMasteryForExercise,
  suggestMasteryStatus,
} from '../store/stats';
import { EXERCISES_BY_ID } from '../data/exercises';
import { PROGRAMS_BY_ID } from '../data/programs';
import { playClickerSound, playSuccessChime } from '../utils/clickerAudio';
import {
  MASTERY_LABELS,
  formatDurationRu,
  formatTimer,
  pluralizeRu,
} from '../utils/formatters';
import {
  IconAlert,
  IconCheck,
  IconCheckCircle,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconClicker,
  IconClock,
  IconPause,
  IconPlay,
  IconRotateCcw,
  IconTarget,
  IconVolume,
  IconVolumeOff,
} from '../components/Icons';

type RepOutcome = 'success' | 'assisted' | 'missed';
type RunnerPhase = 'practice' | 'complete';

const MASTERY_CHOICES: MasteryStatus[] = [
  'learning',
  'practicing',
  'mastered',
  'not_started',
];

const FOCUS_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Сильно отвлекался',
  2: 'Было непросто',
  3: 'Средний фокус',
  4: 'Хороший контакт',
  5: 'Отличный фокус',
};

export function SessionRunnerView({
  config,
  onExit,
  onComplete,
}: {
  config: ActiveSessionConfig;
  onExit: () => void;
  onComplete: () => void;
}) {
  const { state, selectedPet, logSession, toggleSound, showToast } = useApp();

  const pet = state.pets.find((p) => p.id === config.petId) ?? selectedPet ?? null;
  const exercise = EXERCISES_BY_ID[config.exerciseId];
  const program = config.programId ? PROGRAMS_BY_ID[config.programId] : undefined;
  const lesson =
    program && config.lessonId
      ? program.lessons.find((l) => l.id === config.lessonId)
      : undefined;

  const [phase, setPhase] = useState<RunnerPhase>('practice');
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  // Checklist & wizard state
  const [checklistOpen, setChecklistOpen] = useState(true);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [troubleshootOpen, setTroubleshootOpen] = useState(false);
  const [mistakesOpen, setMistakesOpen] = useState(false);

  // Clicker state
  const [clickCount, setClickCount] = useState(0);
  const [clickerPulsing, setClickerPulsing] = useState(false);
  const pulseTimeoutRef = useRef<number | null>(null);

  // Timer state
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Reps state
  const [repHistory, setRepHistory] = useState<RepOutcome[]>([]);

  // Completion screen state
  const [masteryChoice, setMasteryChoice] = useState<MasteryStatus>('learning');
  const [focusRating, setFocusRating] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [notes, setNotes] = useState('');
  const [markLessonCompleted, setMarkLessonCompleted] = useState(true);

  const repsSuccess = repHistory.filter((r) => r === 'success').length;
  const repsAssisted = repHistory.filter((r) => r === 'assisted').length;
  const repsMissed = repHistory.filter((r) => r === 'missed').length;
  const totalReps = repHistory.length;
  const successRate = computeSuccessRate(repsSuccess, repsAssisted, repsMissed);

  const triggerClicker = useCallback(() => {
    if (state.soundEnabled) {
      playClickerSound();
    }
    setClickCount((prev) => prev + 1);
    setClickerPulsing(true);
    if (pulseTimeoutRef.current !== null) {
      window.clearTimeout(pulseTimeoutRef.current);
    }
    pulseTimeoutRef.current = window.setTimeout(() => {
      setClickerPulsing(false);
    }, 180);
  }, [state.soundEnabled]);

  useEffect(() => {
    return () => {
      if (pulseTimeoutRef.current !== null) {
        window.clearTimeout(pulseTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!timerRunning || phase !== 'practice') return;
    const intervalId = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [timerRunning, phase]);

  useEffect(() => {
    if (phase !== 'practice') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' && event.key !== ' ') return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (event.repeat) return;

      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName.toUpperCase();
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }

      event.preventDefault();
      triggerClicker();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, triggerClicker]);

  if (!pet || !exercise) {
    return (
      <div className="runner-shell">
        <div className="page-container" style={{ padding: '32px 16px' }}>
          <div className="empty-state">
            <IconAlert size={32} />
            <h1>Не удалось открыть тренировку</h1>
            <p>Выбранный питомец или упражнение не найдены.</p>
            <button type="button" className="btn btn-primary" onClick={onExit}>
              Вернуться назад
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentStep = exercise.steps[stepIndex] ?? exercise.steps[0];
  const checkedCount = Object.values(checkedItems).filter(Boolean).length;

  const handleToggleChecklistItem = (index: number) => {
    setCheckedItems((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const handleStepChange = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= exercise.steps.length) return;
    setStepIndex(nextIndex);
    setTroubleshootOpen(false);
  };

  const handleAddRep = (outcome: RepOutcome) => {
    setRepHistory((prev) => [...prev, outcome]);
  };

  const handleUndoRep = () => {
    setRepHistory((prev) => prev.slice(0, -1));
  };

  const handleRequestExit = () => {
    if (phase === 'practice' && (totalReps > 0 || elapsedSec >= 10)) {
      setConfirmExitOpen(true);
      return;
    }
    onExit();
  };

  const handleGoToSummary = () => {
    setTimerRunning(false);
    const existingMastery = getPetMasteryForExercise(
      state.mastery,
      pet.id,
      exercise.id
    );
    const currentStatus: MasteryStatus = existingMastery?.status ?? 'not_started';
    const totalSessionsAfter = (existingMastery?.totalSessions ?? 0) + 1;
    const suggested = suggestMasteryStatus(
      currentStatus,
      totalSessionsAfter,
      successRate,
      totalReps
    );
    setMasteryChoice(suggested);
    setMarkLessonCompleted(totalReps > 0 || successRate >= 60);
    setPhase('complete');
  };

  const handleSaveSession = () => {
    logSession(
      {
        petId: pet.id,
        exerciseId: exercise.id,
        programId: config.programId,
        lessonId: config.lessonId,
        durationSec: elapsedSec,
        repsSuccess,
        repsAssisted,
        repsMissed,
        focusRating,
        notes: notes.trim() || undefined,
        markLessonCompleted: config.lessonId ? markLessonCompleted : undefined,
      },
      masteryChoice
    );
    if (state.soundEnabled) {
      playSuccessChime();
    }
    showToast('Тренировка сохранена!', 'success');
    onComplete();
  };

  return (
    <div className="runner-shell">
      <header className="runner-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {confirmExitOpen ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                Выйти без сохранения?
              </span>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={onExit}
              >
                Выйти
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmExitOpen(false)}
              >
                Остаться
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleRequestExit}
            >
              <IconChevronLeft size={18} />
              <span>Завершить / Выйти</span>
            </button>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            minWidth: 0,
            flex: '1 1 auto',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 10px 4px 4px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-hairline)',
              flexShrink: 0,
            }}
          >
            <img
              src={pet.avatarUrl}
              alt={pet.name}
              className="avatar avatar-sm"
            />
            <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700 }}>{pet.name}</span>
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: '1.15rem', lineHeight: 1.2 }}>{exercise.title}</h1>
            {program && lesson && (
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                {program.title} · Неделя {lesson.week}, урок {lesson.order}
              </p>
            )}
          </div>
        </div>

        <div style={{ flexShrink: 0 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={toggleSound}
            aria-pressed={state.soundEnabled}
          >
            {state.soundEnabled ? (
              <>
                <IconVolume size={17} />
                <span>Звук вкл</span>
              </>
            ) : (
              <>
                <IconVolumeOff size={17} />
                <span>Звук выкл</span>
              </>
            )}
          </button>
        </div>
      </header>

      {phase === 'practice' ? (
        <div className="runner-layout">
          <div className="runner-stage">
            {exercise.checklist.length > 0 && (
              <section className="checklist-box">
                <button
                  type="button"
                  aria-expanded={checklistOpen}
                  onClick={() => setChecklistOpen((prev) => !prev)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    background: 'none',
                    border: 0,
                    padding: 0,
                    textAlign: 'left',
                    fontWeight: 700,
                    fontSize: 'var(--text-sm)',
                  }}
                >
                  <span>
                    Чек-лист подготовки ({checkedCount} из {exercise.checklist.length})
                  </span>
                  {checklistOpen ? (
                    <IconChevronDown size={18} />
                  ) : (
                    <IconChevronRight size={18} />
                  )}
                </button>

                {checklistOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                    {exercise.checklist.map((item, idx) => {
                      const inputId = `runner-check-${idx}`;
                      const checked = Boolean(checkedItems[idx]);
                      return (
                        <label
                          key={idx}
                          htmlFor={inputId}
                          style={{
                            textDecoration: checked ? 'line-through' : 'none',
                            color: checked ? 'var(--text-muted)' : 'var(--text-primary)',
                          }}
                        >
                          <input
                            id={inputId}
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleChecklistItem(idx)}
                          />
                          <span>{item}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {currentStep && (
              <section className="step-card" aria-label="Пошаговое руководство">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span className="badge badge-pine">
                    Шаг {currentStep.stepNumber} из {exercise.steps.length}
                  </span>

                  <div
                    role="tablist"
                    aria-label="Шаги упражнения"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    {exercise.steps.map((step, idx) => {
                      const isActive = idx === stepIndex;
                      return (
                        <button
                          key={step.stepNumber}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-label={`Шаг ${step.stepNumber}: ${step.title}`}
                          className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                          style={{
                            width: '32px',
                            height: '32px',
                            minHeight: '32px',
                            padding: 0,
                          }}
                          onClick={() => handleStepChange(idx)}
                        >
                          {step.stepNumber}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <h2 style={{ fontSize: '1.35rem' }}>{currentStep.title}</h2>
                <p style={{ color: 'var(--text-secondary)' }}>{currentStep.instruction}</p>

                <div className="cue-strip">
                  <div className="cue-badge">
                    <span>Команда:</span>
                    <span style={{ fontWeight: 600 }}>{exercise.commandCue}</span>
                  </div>
                  <div className="cue-badge">
                    <span>Жест:</span>
                    <span style={{ fontWeight: 600 }}>{exercise.gestureCue}</span>
                  </div>
                  {currentStep.cueTip && (
                    <div className="cue-badge">
                      <span>Сигнал:</span>
                      <span style={{ fontWeight: 600 }}>{currentStep.cueTip}</span>
                    </div>
                  )}
                </div>

                <div
                  className="card-muted"
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '12px 14px',
                    fontSize: 'var(--text-sm)',
                  }}
                >
                  <span style={{ color: 'var(--accent-pine)', marginTop: '2px', flexShrink: 0 }}>
                    <IconCheckCircle size={18} />
                  </span>
                  <div>
                    <strong>Критерий поощрения:</strong> {currentStep.rewardCriteria}
                  </div>
                </div>

                {currentStep.troubleshootTip && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-expanded={troubleshootOpen}
                      onClick={() => setTroubleshootOpen((prev) => !prev)}
                    >
                      <IconAlert size={16} />
                      <span>
                        {troubleshootOpen ? 'Скрыть подсказку' : 'Если не получается'}
                      </span>
                    </button>

                    {troubleshootOpen && (
                      <div className="troubleshoot-box" style={{ width: '100%' }}>
                        {currentStep.troubleshootTip}
                      </div>
                    )}
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    paddingTop: '8px',
                    borderTop: '1px solid var(--border-hairline)',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={stepIndex === 0}
                    onClick={() => handleStepChange(stepIndex - 1)}
                  >
                    <IconChevronLeft size={17} />
                    <span>Назад</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={stepIndex >= exercise.steps.length - 1}
                    onClick={() => handleStepChange(stepIndex + 1)}
                  >
                    <span>Дальше</span>
                    <IconChevronRight size={17} />
                  </button>
                </div>
              </section>
            )}

            {exercise.commonMistakes.length > 0 && (
              <section className="card">
                <button
                  type="button"
                  aria-expanded={mistakesOpen}
                  onClick={() => setMistakesOpen((prev) => !prev)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    background: 'none',
                    border: 0,
                    padding: 0,
                    textAlign: 'left',
                    fontWeight: 700,
                    fontSize: 'var(--text-sm)',
                  }}
                >
                  <span>Частые ошибки ({exercise.commonMistakes.length})</span>
                  {mistakesOpen ? (
                    <IconChevronDown size={18} />
                  ) : (
                    <IconChevronRight size={18} />
                  )}
                </button>

                {mistakesOpen && (
                  <div className="mistakes-list" style={{ marginTop: '12px' }}>
                    {exercise.commonMistakes.map((item, idx) => (
                      <div key={idx} className="mistake-item">
                        <p>
                          <strong>Ошибка:</strong> {item.mistake}
                        </p>
                        <p style={{ color: 'var(--text-secondary)' }}>
                          <strong>Решение:</strong> {item.fix}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>

          <aside className="runner-sidebar">
            <section className="clicker-panel">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  gap: '8px',
                }}
              >
                <h2 style={{ fontSize: '1.05rem' }}>Кликер-маркер</h2>
                <span className="badge badge-neutral">Щелчков: {clickCount}</span>
              </div>

              <button
                type="button"
                className={`clicker-btn ${clickerPulsing ? 'active clicked' : ''}`}
                onClick={triggerClicker}
              >
                <IconClicker size={28} />
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.2 }}>
                  <span>Кликнуть</span>
                  <small style={{ fontSize: 'var(--text-xs)', fontWeight: 500, opacity: 0.9 }}>
                    или клавиша Пробел
                  </small>
                </span>
              </button>

              {!state.soundEnabled && (
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                  Звук сейчас выключен — работает визуальный сигнал.
                </p>
              )}
            </section>

            <section
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '10px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  gap: '8px',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--text-muted)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 700 }}>
                  <IconClock size={15} /> Таймер сессии
                </span>
                <span>Рекомендуем ~{exercise.recommendedDurationMin} мин</span>
              </div>

              <div className="timer-display">{formatTimer(elapsedSec)}</div>

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', width: '100%' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    timerRunning ? 'btn-secondary' : 'btn-primary'
                  }`}
                  onClick={() => setTimerRunning((prev) => !prev)}
                >
                  {timerRunning ? (
                    <>
                      <IconPause size={16} />
                      <span>Пауза</span>
                    </>
                  ) : (
                    <>
                      <IconPlay size={16} />
                      <span>Старт</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={elapsedSec === 0 && !timerRunning}
                  onClick={() => {
                    setTimerRunning(false);
                    setElapsedSec(0);
                  }}
                >
                  <IconRotateCcw size={16} />
                  <span>Сброс</span>
                </button>
              </div>
            </section>

            <section
              className="card"
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <h2 style={{ fontSize: '1.05rem' }}>Трекер повторений</h2>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={repHistory.length === 0}
                  onClick={handleUndoRep}
                >
                  Отменить −1
                </button>
              </div>

              <div className="rep-controls">
                <button
                  type="button"
                  className="rep-btn rep-btn-success"
                  onClick={() => handleAddRep('success')}
                >
                  <span>Успешно</span>
                  <strong style={{ fontSize: '1.3rem', lineHeight: 1.1 }}>{repsSuccess}</strong>
                  <small>+1</small>
                </button>

                <button
                  type="button"
                  className="rep-btn rep-btn-assist"
                  onClick={() => handleAddRep('assisted')}
                >
                  <span>С подсказкой</span>
                  <strong style={{ fontSize: '1.3rem', lineHeight: 1.1 }}>{repsAssisted}</strong>
                  <small>+1</small>
                </button>

                <button
                  type="button"
                  className="rep-btn rep-btn-miss"
                  onClick={() => handleAddRep('missed')}
                >
                  <span>Не получилось</span>
                  <strong style={{ fontSize: '1.3rem', lineHeight: 1.1 }}>{repsMissed}</strong>
                  <small>+1</small>
                </button>
              </div>

              <div className="rep-summary-bar">
                <div>
                  <span>Успешность:</span> <strong>{successRate}%</strong>
                </div>
                <div>
                  <span>Всего:</span>{' '}
                  <strong>
                    {totalReps}{' '}
                    {pluralizeRu(totalReps, 'повтор', 'повтора', 'повторов')}
                  </strong>
                </div>
              </div>

              {lesson && (
                <div className="card-muted" style={{ padding: '12px 14px', fontSize: 'var(--text-xs)' }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontWeight: 700,
                      color: 'var(--accent-pine)',
                      marginBottom: '4px',
                    }}
                  >
                    <IconTarget size={15} />
                    <span>Цель урока программы</span>
                  </div>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    {lesson.goal}
                  </p>
                  <span style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                    План: {totalReps} / {lesson.targetReps} повт. · цель{' '}
                    {lesson.targetSuccessRate}%
                  </span>
                </div>
              )}
            </section>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={handleGoToSummary}
            >
              <IconCheck size={19} />
              <span>Перейти к итогам тренировки</span>
            </button>
          </aside>
        </div>
      ) : (
        <div style={{ padding: '0 16px' }}>
          <div className="session-complete-card">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
              <span className="badge badge-pine">Итоги занятия</span>
              <h2 style={{ fontSize: '1.55rem' }}>Отличная работа с питомцем: {pet.name}</h2>
              <p style={{ color: 'var(--text-secondary)' }}>
                Упражнение: <strong>{exercise.title}</strong>
              </p>
            </div>

            <div className="pet-meta-grid">
              <div className="stat-tile">
                <span className="stat-tile-label">Время</span>
                <strong className="stat-tile-value" style={{ fontSize: '1.25rem' }}>
                  {elapsedSec > 0 ? formatDurationRu(elapsedSec) : '0 сек'}
                </strong>
              </div>
              <div className="stat-tile">
                <span className="stat-tile-label">Успешность</span>
                <strong className="stat-tile-value" style={{ fontSize: '1.25rem' }}>
                  {successRate}%
                </strong>
              </div>
              <div className="stat-tile">
                <span className="stat-tile-label">Повторения</span>
                <strong className="stat-tile-value" style={{ fontSize: '1.25rem' }}>
                  {totalReps} ({repsSuccess}/{repsAssisted}/{repsMissed})
                </strong>
              </div>
            </div>

            <div className="form-field">
              <span className="form-label">Уровень освоения навыка</span>
              <div className="chip-group" role="group" aria-label="Уровень освоения">
                {MASTERY_CHOICES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`chip ${masteryChoice === status ? 'active' : ''}`}
                    onClick={() => setMasteryChoice(status)}
                  >
                    {MASTERY_LABELS[status]}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <span className="form-label">
                Фокус и вовлечённость питомца: {FOCUS_LABELS[focusRating]}
              </span>
              <div className="mood-selector" role="group" aria-label="Оценка фокуса от 1 до 5">
                {([1, 2, 3, 4, 5] as const).map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    className={`mood-btn ${focusRating === rating ? 'active' : ''}`}
                    onClick={() => setFocusRating(rating)}
                    title={FOCUS_LABELS[rating]}
                    aria-pressed={focusRating === rating}
                  >
                    <strong style={{ fontSize: '1.1rem' }}>{rating}</strong>
                    <span>{rating === 1 ? 'Трудно' : rating === 5 ? 'Супер' : 'Фокус'}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="session-notes-textarea" className="form-label">
                Заметка о тренировке
              </label>
              <textarea
                id="session-notes-textarea"
                className="textarea"
                rows={3}
                placeholder="Что получилось особенно хорошо? Какие отвлечения мешали?"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>

            {config.lessonId && lesson && (
              <label
                htmlFor="session-mark-lesson-complete"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <input
                  id="session-mark-lesson-complete"
                  type="checkbox"
                  checked={markLessonCompleted}
                  onChange={(event) => setMarkLessonCompleted(event.target.checked)}
                  style={{
                    width: '17px',
                    height: '17px',
                    accentColor: 'var(--accent-pine)',
                  }}
                />
                <span>
                  Отметить урок программы выполненным («{exercise.title}»)
                </span>
              </label>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPhase('practice')}
              >
                <IconChevronLeft size={17} />
                <span>Вернуться к тренировке</span>
              </button>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={handleSaveSession}
              >
                <IconCheck size={18} />
                <span>Сохранить тренировку</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
