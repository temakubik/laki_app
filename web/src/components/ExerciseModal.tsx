import { useEffect } from 'react';
import type { ActiveSessionConfig, MasteryStatus, SkillLevel } from '../types/domain';
import { useApp } from '../store/AppContext';
import { getPetMasteryForExercise } from '../store/stats';
import { EXERCISES_BY_ID } from '../data/exercises';
import {
  CATEGORY_LABELS,
  LEVEL_LABELS,
  MASTERY_LABELS,
  SPECIES_LABELS,
  pluralizeRu,
} from '../utils/formatters';
import {
  IconAlert,
  IconCheck,
  IconCheckCircle,
  IconClock,
  IconClose,
  IconPlay,
  IconSparkles,
  IconTarget,
} from './Icons';

function getDifficultyBadgeClass(level: SkillLevel): string {
  switch (level) {
    case 'beginner':
      return 'badge-pine';
    case 'intermediate':
      return 'badge-amber';
    case 'advanced':
      return 'badge-terracotta';
  }
}

function getMasteryBadgeClass(status: MasteryStatus): string {
  switch (status) {
    case 'mastered':
      return 'badge-pine';
    case 'practicing':
      return 'badge-amber';
    case 'learning':
      return 'badge-terracotta';
    case 'not_started':
      return 'badge-neutral';
  }
}

export function ExerciseModal({
  exerciseId,
  onClose,
  onStartSession,
}: {
  exerciseId: string | null;
  onClose: () => void;
  onStartSession: (cfg: ActiveSessionConfig) => void;
}) {
  const { state, selectedPet } = useApp();
  const exercise = exerciseId ? EXERCISES_BY_ID[exerciseId] : undefined;

  useEffect(() => {
    if (!exercise) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [exercise, onClose]);

  if (!exercise) {
    return null;
  }

  const masteryRecord = selectedPet
    ? getPetMasteryForExercise(state.mastery, selectedPet.id, exercise.id)
    : undefined;
  const masteryStatus: MasteryStatus = masteryRecord?.status ?? 'not_started';

  const handleStart = () => {
    const petId = selectedPet?.id ?? state.pets[0]?.id ?? '';
    onClose();
    onStartSession({
      petId,
      exerciseId: exercise.id,
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="modal modal-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exercise-modal-title"
      >
        <div className="modal-header">
          <div>
            <div className="chip-group" style={{ marginBottom: '8px' }}>
              <span className="badge badge-neutral">
                {CATEGORY_LABELS[exercise.category]}
              </span>
              <span className={`badge ${getDifficultyBadgeClass(exercise.difficulty)}`}>
                {LEVEL_LABELS[exercise.difficulty]}
              </span>
              {selectedPet && (
                <span className={`badge ${getMasteryBadgeClass(masteryStatus)}`}>
                  {selectedPet.name}: {MASTERY_LABELS[masteryStatus]}
                </span>
              )}
              {exercise.species.map((sp) => (
                <span key={sp} className="badge badge-neutral">
                  {SPECIES_LABELS[sp]}
                </span>
              ))}
            </div>
            <h2 id="exercise-modal-title">{exercise.title}</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Закрыть карточку упражнения"
          >
            <IconClose size={20} />
          </button>
        </div>

        <div className="modal-body">
          <p style={{ color: 'var(--text-secondary)' }}>{exercise.summary}</p>

          <div className="cue-strip">
            <div className="cue-badge">
              <span>Голосовая команда:</span>
              <span style={{ fontWeight: 600 }}>{exercise.commandCue}</span>
            </div>
            <div className="cue-badge">
              <span>Жест рукой:</span>
              <span style={{ fontWeight: 600 }}>{exercise.gestureCue}</span>
            </div>
          </div>

          <div className="pet-meta-grid">
            <div className="pet-meta-item">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <IconClock size={14} /> Длительность
              </span>
              <strong>~{exercise.recommendedDurationMin} мин</strong>
            </div>
            <div className="pet-meta-item">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <IconTarget size={14} /> Повторения
              </span>
              <strong>
                {exercise.recommendedReps}{' '}
                {pluralizeRu(exercise.recommendedReps, 'повтор', 'повтора', 'повторов')}
              </strong>
            </div>
            <div className="pet-meta-item">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <IconCheckCircle size={14} /> Инвентарь
              </span>
              <strong>
                {exercise.equipment.length > 0
                  ? exercise.equipment.join(', ')
                  : 'Не требуется'}
              </strong>
            </div>
          </div>

          <div className="card-muted">
            <h3
              className="section-title"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}
            >
              <IconSparkles size={18} />
              <span>Зачем это нужно</span>
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-sm)' }}>
              {exercise.whyItMatters}
            </p>
          </div>

          {exercise.checklist.length > 0 && (
            <section>
              <h3 className="section-title">Чек-лист подготовки</h3>
              <div className="checklist-box">
                <ul
                  style={{
                    margin: 0,
                    padding: 0,
                    listStyle: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  {exercise.checklist.map((item, idx) => (
                    <li
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                        fontSize: 'var(--text-sm)',
                      }}
                    >
                      <span style={{ color: 'var(--accent-pine)', marginTop: '2px', flexShrink: 0 }}>
                        <IconCheck size={16} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          <section>
            <h3 className="section-title">Пошаговое выполнение</h3>
            <div className="steps-timeline">
              {exercise.steps.map((step) => (
                <div key={step.stepNumber} className="step-item">
                  <span
                    className="badge badge-pine"
                    style={{
                      width: '32px',
                      height: '32px',
                      padding: 0,
                      justifyContent: 'center',
                      fontSize: 'var(--text-sm)',
                    }}
                  >
                    {step.stepNumber}
                  </span>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      minWidth: 0,
                    }}
                  >
                    <h4 style={{ fontSize: '1rem' }}>{step.title}</h4>
                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                      {step.instruction}
                    </p>
                    {step.cueTip && (
                      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                        <strong>Подсказка по сигналу:</strong> {step.cueTip}
                      </p>
                    )}
                    <p style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-pine)' }}>
                      <strong>Когда поощрять:</strong> {step.rewardCriteria}
                    </p>
                    {step.troubleshootTip && (
                      <div className="troubleshoot-box">
                        <strong>Если не получается:</strong> {step.troubleshootTip}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {exercise.commonMistakes.length > 0 && (
            <section>
              <h3
                className="section-title"
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <IconAlert size={18} />
                <span>Частые ошибки и как исправить</span>
              </h3>
              <div className="mistakes-list">
                {exercise.commonMistakes.map((item, idx) => (
                  <div key={idx} className="mistake-item">
                    <p>
                      <strong>Ошибка:</strong> {item.mistake}
                    </p>
                    <p style={{ color: 'var(--text-secondary)' }}>
                      <strong>Как исправить:</strong> {item.fix}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {exercise.progressionTips.length > 0 && (
            <section>
              <h3 className="section-title">Как усложнять дальше (правило 3D)</h3>
              <div className="card-muted">
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {exercise.progressionTips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            </section>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Закрыть
          </button>
          <button type="button" className="btn btn-primary" onClick={handleStart}>
            <IconPlay size={18} />
            <span>Начать тренировку</span>
          </button>
        </div>
      </div>
    </div>
  );
}
