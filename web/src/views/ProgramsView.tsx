import { useMemo, useState } from 'react';
import type {
  ActiveSessionConfig,
  PetSpecies,
  ProgramLesson,
  SkillLevel,
} from '../types/domain';
import { useApp } from '../store/AppContext';
import { getProgramProgress } from '../store/stats';
import { PROGRAMS } from '../data/programs';
import { EXERCISES_BY_ID } from '../data/exercises';
import {
  LEVEL_LABELS,
  SPECIES_LABELS,
  pluralizeRu,
} from '../utils/formatters';
import {
  IconAward,
  IconCheck,
  IconCheckCircle,
  IconChevronDown,
  IconChevronRight,
  IconCompass,
  IconPlay,
  IconTarget,
} from '../components/Icons';

type SpeciesFilter = 'all' | PetSpecies;
type LevelFilter = 'all' | SkillLevel;

const SPECIES_FILTERS: { id: SpeciesFilter; label: string }[] = [
  { id: 'all', label: 'Все виды' },
  { id: 'dog', label: SPECIES_LABELS.dog },
  { id: 'cat', label: SPECIES_LABELS.cat },
  { id: 'other', label: SPECIES_LABELS.other },
];

const LEVEL_FILTERS: { id: LevelFilter; label: string }[] = [
  { id: 'all', label: 'Любой уровень' },
  { id: 'beginner', label: LEVEL_LABELS.beginner },
  { id: 'intermediate', label: LEVEL_LABELS.intermediate },
  { id: 'advanced', label: LEVEL_LABELS.advanced },
];

const PROGRAM_ACCENT_CLASS = {
  pine: 'program-accent-pine',
  terracotta: 'program-accent-terracotta',
  ochre: 'program-accent-ochre',
  slate: 'program-accent-slate',
} as const;

export function ProgramsView({
  onStartSession,
  onOpenExercise,
}: {
  onStartSession: (cfg: ActiveSessionConfig) => void;
  onOpenExercise: (exerciseId: string) => void;
}) {
  const { state, selectedPet, enrollInProgram, showToast } = useApp();
  const [speciesFilter, setSpeciesFilter] = useState<SpeciesFilter>('all');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [expandedProgramIds, setExpandedProgramIds] = useState<Record<string, boolean>>(() => {
    if (selectedPet?.activeProgramId) {
      return { [selectedPet.activeProgramId]: true };
    }
    return {};
  });

  const filteredPrograms = useMemo(() => {
    return PROGRAMS.filter((program) => {
      if (speciesFilter !== 'all' && !program.species.includes(speciesFilter)) {
        return false;
      }
      if (levelFilter !== 'all' && program.level !== levelFilter) {
        return false;
      }
      return true;
    });
  }, [speciesFilter, levelFilter]);

  const toggleSyllabus = (programId: string) => {
    setExpandedProgramIds((prev) => ({
      ...prev,
      [programId]: !prev[programId],
    }));
  };

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">Программы дрессировки</h1>
          <p className="page-subtitle">
            Структурированные курсы по неделям — от базового контакта до спокойных прогулок и трюков.
          </p>
        </div>
      </header>

      <div className="filter-bar" role="region" aria-label="Фильтры программ">
        <div className="chip-group" role="group" aria-label="Фильтр по виду животного">
          {SPECIES_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip ${speciesFilter === item.id ? 'active' : ''}`}
              onClick={() => setSpeciesFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="chip-group" role="group" aria-label="Фильтр по сложности">
          {LEVEL_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip ${levelFilter === item.id ? 'active' : ''}`}
              onClick={() => setLevelFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {filteredPrograms.length === 0 ? (
        <div className="empty-state">
          <IconCompass size={32} />
          <h2>Программ по выбранным фильтрам нет</h2>
          <p>Попробуйте сбросить фильтры по виду питомца или уровню сложности.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setSpeciesFilter('all');
              setLevelFilter('all');
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <div className="programs-grid">
          {filteredPrograms.map((program) => {
            const enrollment = selectedPet
              ? state.enrollments.find(
                  (e) => e.petId === selectedPet.id && e.programId === program.id
                )
              : undefined;
            const progress = getProgramProgress(enrollment, program);
            const isActiveForPet = selectedPet?.activeProgramId === program.id;
            const isExpanded = Boolean(expandedProgramIds[program.id]);
            const isRecommendedForPet =
              selectedPet !== null && program.species.includes(selectedPet.species);

            const weeksMap = new Map<number, ProgramLesson[]>();
            const sortedLessons = [...program.lessons].sort((a, b) =>
              a.week !== b.week ? a.week - b.week : a.order - b.order
            );
            for (const lesson of sortedLessons) {
              const existing = weeksMap.get(lesson.week);
              if (existing) {
                existing.push(lesson);
              } else {
                weeksMap.set(lesson.week, [lesson]);
              }
            }
            const weekEntries = Array.from(weeksMap.entries()).sort((a, b) => a[0] - b[0]);

            const handlePrimaryAction = () => {
              if (!selectedPet) {
                const firstLesson = sortedLessons[0];
                if (firstLesson) {
                  onStartSession({
                    petId: '',
                    exerciseId: firstLesson.exerciseId,
                    programId: program.id,
                    lessonId: firstLesson.id,
                  });
                }
                return;
              }

              if (enrollment && isActiveForPet && progress.nextLesson) {
                onStartSession({
                  petId: selectedPet.id,
                  exerciseId: progress.nextLesson.exerciseId,
                  programId: program.id,
                  lessonId: progress.nextLesson.id,
                });
                return;
              }

              enrollInProgram(selectedPet.id, program.id);
              setExpandedProgramIds((prev) => ({ ...prev, [program.id]: true }));
              showToast(
                enrollment
                  ? `Активная программа переключена на «${program.title}»`
                  : `Питомец ${selectedPet.name} записан на программу «${program.title}»`,
                'success'
              );
            };

            return (
              <article
                key={program.id}
                className={`program-card ${PROGRAM_ACCENT_CLASS[program.accentColor]}`}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div className="chip-group">
                    <span className="badge badge-neutral">
                      {LEVEL_LABELS[program.level]}
                    </span>
                    <span className="badge badge-neutral">
                      {program.species.map((sp) => SPECIES_LABELS[sp]).join(' · ')}
                    </span>
                    {isActiveForPet && (
                      <span className="badge badge-pine">Активная программа</span>
                    )}
                    {!isActiveForPet && isRecommendedForPet && (
                      <span className="badge badge-amber">
                        Подходит для {selectedPet.name}
                      </span>
                    )}
                  </div>

                  <h2 style={{ fontSize: '1.35rem' }}>{program.title}</h2>
                  <p style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {program.subtitle}
                  </p>
                </div>

                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                  {program.description}
                </p>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                  }}
                >
                  <span>
                    {program.durationWeeks}{' '}
                    {pluralizeRu(program.durationWeeks, 'неделя', 'недели', 'недель')}
                  </span>
                  <span>·</span>
                  <span>
                    {program.sessionsPerWeek}{' '}
                    {pluralizeRu(
                      program.sessionsPerWeek,
                      'занятие',
                      'занятия',
                      'занятий'
                    )}{' '}
                    в неделю
                  </span>
                  <span>·</span>
                  <span>
                    {program.lessons.length}{' '}
                    {pluralizeRu(program.lessons.length, 'урок', 'урока', 'уроков')}
                  </span>
                </div>

                {program.goals.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: 'var(--text-sm)', fontWeight: 700, marginBottom: '6px' }}>
                      Чему научится питомец:
                    </h3>
                    <ul
                      style={{
                        margin: 0,
                        padding: 0,
                        listStyle: 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        fontSize: 'var(--text-sm)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {program.goals.map((goal, idx) => (
                        <li
                          key={idx}
                          style={{ display: 'flex', alignItems: 'flex-start', gap: '7px' }}
                        >
                          <span style={{ color: 'var(--accent-pine)', marginTop: '2px', flexShrink: 0 }}>
                            <IconCheck size={15} />
                          </span>
                          <span>{goal}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedPet && enrollment && (
                  <div className="card-muted" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '14px 16px' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        fontSize: 'var(--text-sm)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      <span>
                        Прогресс ({selectedPet.name}):{' '}
                        <strong>
                          {progress.completedCount} из {progress.totalCount}
                        </strong>
                      </span>
                      <strong>{progress.percent}%</strong>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    {progress.isCompleted ? (
                      <p
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: 'var(--text-xs)',
                          color: 'var(--accent-pine)',
                          fontWeight: 600,
                        }}
                      >
                        <IconAward size={15} />
                        <span>Программа полностью завершена — можно повторять любые уроки.</span>
                      </p>
                    ) : (
                      progress.nextLesson && (
                        <p
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: 'var(--text-xs)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <IconTarget size={15} />
                          <span>
                            Следующий урок:{' '}
                            <strong>
                              {EXERCISES_BY_ID[progress.nextLesson.exerciseId]?.title ??
                                progress.nextLesson.exerciseId}
                            </strong>
                          </span>
                        </p>
                      )
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
                  {selectedPet && enrollment && isActiveForPet && progress.isCompleted ? (
                    <span className="badge badge-pine">
                      <IconCheckCircle size={15} />
                      <span>Курс пройден</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handlePrimaryAction}
                    >
                      <IconPlay size={17} />
                      <span>
                        {enrollment ? 'Продолжить программу' : 'Выбрать программу'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-secondary"
                    aria-expanded={isExpanded}
                    onClick={() => toggleSyllabus(program.id)}
                  >
                    {isExpanded ? (
                      <>
                        <IconChevronDown size={17} />
                        <span>Скрыть учебный план</span>
                      </>
                    ) : (
                      <>
                        <IconChevronRight size={17} />
                        <span>Учебный план ({program.lessons.length})</span>
                      </>
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div className="program-detail">
                    {weekEntries.map(([weekNum, lessons]) => (
                      <div key={weekNum} className="syllabus-week">
                        <h3 style={{ fontSize: '0.96rem', color: 'var(--text-secondary)' }}>
                          Неделя {weekNum}
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {lessons.map((lesson) => {
                            const exercise = EXERCISES_BY_ID[lesson.exerciseId];
                            const isCompleted = Boolean(
                              enrollment?.completedLessonIds.includes(lesson.id)
                            );
                            const isCurrent = Boolean(
                              !isCompleted && enrollment?.currentLessonId === lesson.id
                            );

                            return (
                              <div
                                key={lesson.id}
                                className={`syllabus-lesson ${
                                  isCompleted
                                    ? 'lesson-row-done'
                                    : isCurrent
                                      ? 'lesson-row-active'
                                      : ''
                                }`}
                              >
                                <div style={{ minWidth: 0, flex: 1 }}>
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      flexWrap: 'wrap',
                                      marginBottom: '4px',
                                    }}
                                  >
                                    {isCompleted ? (
                                      <span className="badge badge-pine">
                                        <IconCheck size={13} />
                                        <span>Пройден</span>
                                      </span>
                                    ) : isCurrent ? (
                                      <span className="badge badge-terracotta">Текущий</span>
                                    ) : (
                                      <span className="badge badge-neutral">Впереди</span>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => onOpenExercise(lesson.exerciseId)}
                                      style={{
                                        background: 'none',
                                        border: 0,
                                        padding: 0,
                                        textAlign: 'left',
                                        fontWeight: 700,
                                        fontSize: '0.95rem',
                                        color: 'var(--accent-pine)',
                                      }}
                                    >
                                      {exercise?.title ?? lesson.exerciseId}
                                    </button>
                                  </div>

                                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                                    {lesson.goal}
                                  </p>
                                  <p
                                    style={{
                                      fontSize: 'var(--text-xs)',
                                      color: 'var(--text-muted)',
                                      marginTop: '2px',
                                      fontVariantNumeric: 'tabular-nums',
                                    }}
                                  >
                                    Цель: {lesson.targetReps}{' '}
                                    {pluralizeRu(
                                      lesson.targetReps,
                                      'повтор',
                                      'повтора',
                                      'повторов'
                                    )}{' '}
                                    · от {lesson.targetSuccessRate}% чистого выполнения
                                  </p>
                                </div>

                                <div style={{ flexShrink: 0 }}>
                                  <button
                                    type="button"
                                    className={`btn btn-sm ${
                                      isCurrent ? 'btn-primary' : 'btn-secondary'
                                    }`}
                                    onClick={() =>
                                      onStartSession({
                                        petId:
                                          selectedPet?.id ?? state.pets[0]?.id ?? '',
                                        exerciseId: lesson.exerciseId,
                                        programId: program.id,
                                        lessonId: lesson.id,
                                      })
                                    }
                                  >
                                    <IconPlay size={15} />
                                    <span>Тренировать</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
