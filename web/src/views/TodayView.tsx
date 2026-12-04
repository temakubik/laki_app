import type { ActiveSessionConfig, ActiveTab } from '../types/domain';
import { useApp } from '../store/AppContext';
import {
  computePetStreak,
  getDailyActivity,
  getPetMasterySummary,
  getProgramProgress,
} from '../store/stats';
import { EXERCISES, EXERCISES_BY_ID } from '../data/exercises';
import { PROGRAMS_BY_ID } from '../data/programs';
import {
  LEVEL_LABELS,
  MOTIVATION_LABELS,
  SPECIES_LABELS,
  pluralizeRu,
} from '../utils/formatters';
import {
  IconAward,
  IconBook,
  IconCheckCircle,
  IconChevronRight,
  IconClock,
  IconCompass,
  IconFlame,
  IconPaw,
  IconPlay,
  IconPlus,
  IconSparkles,
  IconTarget,
} from '../components/Icons';

export interface TodayViewProps {
  onStartSession: (cfg: ActiveSessionConfig) => void;
  onNavigate: (tab: ActiveTab) => void;
  onAddPet: () => void;
  onOpenExercise: (exerciseId: string) => void;
}

export function TodayView({
  onStartSession,
  onNavigate,
  onAddPet,
  onOpenExercise,
}: TodayViewProps) {
  const { state, selectedPet } = useApp();

  if (!selectedPet) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <img
            src="./images/hero-dog-training.png"
            alt="Дрессировка с положительным подкреплением"
            style={{
              width: '260px',
              maxWidth: '100%',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-hairline)',
            }}
          />
          <h1 className="page-title">Добро пожаловать в «Лапку»</h1>
          <p>
            Полевой дневник заботливой дрессировки. Добавьте карточку первого питомца, чтобы
            выбрать программу занятий, пользоваться кликером и отслеживать прогресс.
          </p>
          <div className="hero-actions" style={{ justifyContent: 'center', marginTop: '8px' }}>
            <button type="button" className="btn btn-primary btn-lg" onClick={onAddPet}>
              <IconPlus size={18} />
              <span>Добавить первого питомца</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => onNavigate('library')}
            >
              <IconBook size={18} />
              <span>Изучить упражнения и гид</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const streak = computePetStreak(state.sessions, selectedPet.id);
  const daily14 = getDailyActivity(state.sessions, selectedPet.id, 14);
  const sessions14Count = daily14.reduce((acc, day) => acc + day.sessionsCount, 0);
  const minutes14Total = daily14.reduce((acc, day) => acc + day.minutes, 0);
  const masterySummary = getPetMasterySummary(state.mastery, selectedPet.id);

  const activeProgram = selectedPet.activeProgramId
    ? PROGRAMS_BY_ID[selectedPet.activeProgramId]
    : undefined;
  const enrollment = activeProgram
    ? state.enrollments.find(
        (item) => item.petId === selectedPet.id && item.programId === activeProgram.id,
      )
    : undefined;
  const programProgress = activeProgram
    ? getProgramProgress(enrollment, activeProgram)
    : null;
  const completedLessonSet = new Set(enrollment?.completedLessonIds ?? []);

  const nextLesson = programProgress?.nextLesson ?? null;
  const nextExercise = nextLesson ? EXERCISES_BY_ID[nextLesson.exerciseId] : undefined;

  const speciesExercises = EXERCISES.filter((ex) =>
    ex.species.includes(selectedPet.species),
  );
  const fallbackExercise = speciesExercises[0] ?? EXERCISES[0];

  const orderedLessons = activeProgram
    ? [...activeProgram.lessons].sort((a, b) => a.week - b.week || a.order - b.order)
    : [];
  const upcomingLessons = (() => {
    if (orderedLessons.length === 0) return [];
    const nextIdx = nextLesson
      ? orderedLessons.findIndex((lesson) => lesson.id === nextLesson.id)
      : -1;
    if (nextIdx === -1) {
      return orderedLessons.slice(-4);
    }
    const startIdx = Math.max(0, nextIdx - 1);
    return orderedLessons.slice(startIdx, startIdx + 4);
  })();

  return (
    <div className="page-container">
      {/* Hero-баннер */}
      <section className="hero-banner" aria-label="План тренировки на сегодня">
        <div className="hero-content">
          <p
            style={{
              fontSize: '0.85rem',
              fontWeight: 700,
              color: 'var(--accent-pine)',
              marginBottom: '6px',
            }}
          >
            {SPECIES_LABELS[selectedPet.species]}
            {selectedPet.breed ? ` · ${selectedPet.breed}` : ''} ·{' '}
            {LEVEL_LABELS[selectedPet.skillLevel]}
          </p>

          <h1 className="page-title">Сегодня с питомцем: {selectedPet.name}</h1>

          {activeProgram && nextLesson && nextExercise ? (
            <>
              <p className="page-subtitle">
                Программа «{activeProgram.title}» (неделя {nextLesson.week}). Следующий урок:{' '}
                <strong>{nextExercise.title}</strong> — {nextLesson.goal}
              </p>
              <p
                style={{
                  marginTop: '8px',
                  fontSize: '0.86rem',
                  color: 'var(--text-muted)',
                }}
              >
                Ориентир: ~{nextExercise.recommendedDurationMin} мин · цель{' '}
                {nextLesson.targetReps}{' '}
                {pluralizeRu(nextLesson.targetReps, 'повторение', 'повторения', 'повторений')}{' '}
                ({nextLesson.targetSuccessRate}% успеха)
              </p>
              <div className="hero-actions" style={{ marginTop: '18px' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() =>
                    onStartSession({
                      petId: selectedPet.id,
                      exerciseId: nextExercise.id,
                      programId: activeProgram.id,
                      lessonId: nextLesson.id,
                    })
                  }
                >
                  <IconPlay size={18} />
                  <span>Начать тренировку</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onOpenExercise(nextExercise.id)}
                >
                  <span>Карточка упражнения</span>
                </button>
              </div>
            </>
          ) : activeProgram && programProgress?.isCompleted ? (
            <>
              <p className="page-subtitle">
                Программа «{activeProgram.title}» полностью завершена! Выберите следующий курс
                или проведите короткое поддерживающее занятие.
              </p>
              <div className="hero-actions" style={{ marginTop: '18px' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => onNavigate('programs')}
                >
                  <IconCompass size={18} />
                  <span>Выбрать программу</span>
                </button>
                {fallbackExercise && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      onStartSession({
                        petId: selectedPet.id,
                        exerciseId: fallbackExercise.id,
                      })
                    }
                  >
                    <IconPlay size={16} />
                    <span>Быстрая тренировка: {fallbackExercise.title}</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="page-subtitle">
                Выберите подходящую программу дрессировки или начните с короткого базового
                упражнения из библиотеки.
              </p>
              <div className="hero-actions" style={{ marginTop: '18px' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => onNavigate('programs')}
                >
                  <IconCompass size={18} />
                  <span>Выбрать программу</span>
                </button>
                {fallbackExercise && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      onStartSession({
                        petId: selectedPet.id,
                        exerciseId: fallbackExercise.id,
                      })
                    }
                  >
                    <IconPlay size={16} />
                    <span>Быстрая тренировка</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        <div className="hero-media">
          <img
            src="./images/hero-dog-training.png"
            alt="Иллюстрация позитивной дрессировки питомца"
          />
        </div>
      </section>

      {/* Полоса быстрых метрик */}
      <section className="stat-strip" aria-label="Ключевые показатели">
        <div className="stat-tile">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-terracotta)' }}>
            <IconFlame size={16} />
            <span className="stat-tile-label">Текущий стрик</span>
          </div>
          <strong className="stat-tile-value">
            {streak.currentStreak}{' '}
            {pluralizeRu(streak.currentStreak, 'день', 'дня', 'дней')}
          </strong>
          <span className="stat-tile-label" style={{ fontWeight: 500 }}>
            {streak.trainedToday
              ? 'Сегодня уже позанимались'
              : 'Достаточно 3–5 минут сегодня'}
          </span>
        </div>

        <div className="stat-tile">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-pine)' }}>
            <IconClock size={16} />
            <span className="stat-tile-label">За 14 дней</span>
          </div>
          <strong className="stat-tile-value">{sessions14Count}</strong>
          <span className="stat-tile-label" style={{ fontWeight: 500 }}>
            {pluralizeRu(sessions14Count, 'тренировка', 'тренировки', 'тренировок')} ·{' '}
            {minutes14Total} мин
          </span>
        </div>

        <div className="stat-tile">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-ochre)' }}>
            <IconAward size={16} />
            <span className="stat-tile-label">Освоенные команды</span>
          </div>
          <strong className="stat-tile-value">{masterySummary.mastered}</strong>
          <span className="stat-tile-label" style={{ fontWeight: 500 }}>
            В работе: {masterySummary.learning + masterySummary.practicing}
          </span>
        </div>

        <div className="stat-tile">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-slate)' }}>
            <IconTarget size={16} />
            <span className="stat-tile-label">Прогресс программы</span>
          </div>
          <strong className="stat-tile-value">
            {programProgress ? `${programProgress.percent}%` : '—'}
          </strong>
          <span className="stat-tile-label" style={{ fontWeight: 500 }}>
            {activeProgram && programProgress
              ? `${programProgress.completedCount} из ${programProgress.totalCount} уроков`
              : 'Программа не выбрана'}
          </span>
        </div>
      </section>

      {/* Основная сетка дня */}
      <div className="today-grid">
        {/* Ближайшие уроки программы или стартовые упражнения */}
        <section className="card" aria-label="Ближайшие уроки">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
              marginBottom: '14px',
            }}
          >
            <div>
              <h2 className="section-title" style={{ margin: 0 }}>
                {activeProgram ? `Ближайшие уроки · ${activeProgram.title}` : 'Рекомендуемые упражнения'}
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '3px' }}>
                {activeProgram
                  ? 'Нажмите на название, чтобы открыть разбор техники, или сразу запустите занятие'
                  : `Подборка упражнений для вида «${SPECIES_LABELS[selectedPet.species]}»`}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate(activeProgram ? 'programs' : 'library')}
            >
              <span>{activeProgram ? 'Весь план' : 'Вся библиотека'}</span>
              <IconChevronRight size={15} />
            </button>
          </div>

          {activeProgram && upcomingLessons.length > 0 ? (
            <div className="lesson-list">
              {upcomingLessons.map((lesson) => {
                const exercise = EXERCISES_BY_ID[lesson.exerciseId];
                if (!exercise) return null;
                const isDone = completedLessonSet.has(lesson.id);
                const isCurrent = nextLesson?.id === lesson.id;
                const rowClass = `lesson-row${isDone ? ' lesson-row-done' : ''}${isCurrent ? ' lesson-row-active' : ''}`;

                return (
                  <div key={lesson.id} className={rowClass}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        minWidth: 0,
                        flex: 1,
                      }}
                    >
                      <span
                        className={`badge ${
                          isDone ? 'badge-pine' : isCurrent ? 'badge-terracotta' : 'badge-neutral'
                        }`}
                        style={{ flexShrink: 0 }}
                      >
                        {isDone ? (
                          <>
                            <IconCheckCircle size={13} />
                            <span>Готово</span>
                          </>
                        ) : (
                          <span>Урок {lesson.order}</span>
                        )}
                      </span>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <button
                          type="button"
                          onClick={() => onOpenExercise(exercise.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            textAlign: 'left',
                            fontWeight: 700,
                            fontSize: '0.96rem',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                          }}
                        >
                          {exercise.title}
                        </button>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          Неделя {lesson.week} · {lesson.goal}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onOpenExercise(exercise.id)}
                      >
                        Техника
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() =>
                          onStartSession({
                            petId: selectedPet.id,
                            exerciseId: exercise.id,
                            programId: activeProgram.id,
                            lessonId: lesson.id,
                          })
                        }
                      >
                        <IconPlay size={14} />
                        <span>{isDone ? 'Повторить' : 'Занятие'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="lesson-list">
              {speciesExercises.slice(0, 4).map((exercise) => (
                <div key={exercise.id} className="lesson-row">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <button
                      type="button"
                      onClick={() => onOpenExercise(exercise.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        textAlign: 'left',
                        fontWeight: 700,
                        fontSize: '0.96rem',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                      }}
                    >
                      {exercise.title}
                    </button>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Команда: «{exercise.commandCue}» · ~{exercise.recommendedDurationMin} мин
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onOpenExercise(exercise.id)}
                    >
                      Подробнее
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        onStartSession({
                          petId: selectedPet.id,
                          exerciseId: exercise.id,
                        })
                      }
                    >
                      <IconPlay size={14} />
                      <span>Начать</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Боковая колонка: быстрый гид и заметка по питомцу */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <section className="card" aria-label="Гид по дрессировке">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-pine)', marginBottom: '8px' }}>
              <IconBook size={18} />
              <h2 className="section-title" style={{ margin: 0 }}>
                Гид «Как дрессировать»
              </h2>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Работает правило 1 секунды: щёлкайте кликером или говорите маркер «Да!» ровно в
              момент верного действия, а лакомство отдавайте сразу после щелчка.
            </p>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: '8px' }}>
              Занимайтесь короткими сессиями по 3–5 минут и всегда завершайте занятие на лёгком
              успешном повторении.
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: '14px', width: '100%' }}
              onClick={() => onNavigate('library')}
            >
              <IconSparkles size={16} />
              <span>Открыть гид и все упражнения</span>
            </button>
          </section>

          <section className="card-muted" aria-label="Памятка по питомцу">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <IconPaw size={18} />
              <h3 style={{ fontSize: '1.05rem', margin: 0 }}>Памятка: {selectedPet.name}</h3>
            </div>
            {selectedPet.favoriteTreat && (
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                <strong>Любимое поощрение:</strong> {selectedPet.favoriteTreat}
              </p>
            )}
            {selectedPet.motivations.length > 0 && (
              <div className="chip-group" style={{ marginTop: '8px' }}>
                {selectedPet.motivations.map((tag) => (
                  <span key={tag} className="badge badge-pine">
                    {MOTIVATION_LABELS[tag]}
                  </span>
                ))}
              </div>
            )}
            {selectedPet.notes && (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '10px' }}>
                {selectedPet.notes}
              </p>
            )}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '14px' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('pets')}
              >
                Карточка питомца
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('progress')}
              >
                Журнал прогресса
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
