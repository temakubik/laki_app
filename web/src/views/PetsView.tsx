import { useState } from 'react';
import type {
  ActiveSessionConfig,
  ActiveTab,
  MasteryStatus,
  Pet,
} from '../types/domain';
import { useApp } from '../store/AppContext';
import { getProgramProgress } from '../store/stats';
import { EXERCISES_BY_ID } from '../data/exercises';
import { PROGRAMS_BY_ID } from '../data/programs';
import {
  formatAgeRu,
  LEVEL_LABELS,
  MASTERY_LABELS,
  MOTIVATION_LABELS,
  pluralizeRu,
  SPECIES_LABELS,
} from '../utils/formatters';
import { PetCard } from '../components/PetCard';
import {
  IconAward,
  IconCompass,
  IconEdit,
  IconPlay,
  IconPlus,
  IconTrash,
} from '../components/Icons';

export interface PetsViewProps {
  onAddPet: () => void;
  onEditPet: (pet: Pet) => void;
  onStartSession: (cfg: ActiveSessionConfig) => void;
  onNavigate: (tab: ActiveTab) => void;
}

const MASTERY_FILTER_OPTIONS: { value: 'all' | MasteryStatus; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'mastered', label: 'Освоено' },
  { value: 'practicing', label: 'Закрепляем' },
  { value: 'learning', label: 'Изучаем' },
];

const MASTERY_STATUS_ORDER: Record<MasteryStatus, number> = {
  mastered: 0,
  practicing: 1,
  learning: 2,
  not_started: 3,
};

const MASTERY_BADGE_CLASS: Record<MasteryStatus, string> = {
  mastered: 'badge-pine',
  practicing: 'badge-amber',
  learning: 'badge-terracotta',
  not_started: 'badge-neutral',
};

export function PetsView({
  onAddPet,
  onEditPet,
  onStartSession,
  onNavigate,
}: PetsViewProps) {
  const {
    state,
    selectedPet,
    selectPet,
    deletePet,
    setMasteryStatus,
    showToast,
  } = useApp();

  const [masteryFilter, setMasteryFilter] = useState<'all' | MasteryStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activePet = selectedPet ?? state.pets[0] ?? null;

  if (state.pets.length === 0 || !activePet) {
    return (
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Питомцы</h1>
            <p className="page-subtitle">
              Профили животных, любимые поощрения и карта освоенных команд
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={onAddPet}>
            <IconPlus size={18} />
            <span>Добавить питомца</span>
          </button>
        </div>

        <div className="empty-state">
          <h2>Список питомцев пуст</h2>
          <p>
            Создайте карточку питомца, чтобы подобрать программу обучения и отслеживать
            прогресс по каждому навыку.
          </p>
          <button type="button" className="btn btn-primary btn-lg" onClick={onAddPet}>
            <IconPlus size={18} />
            <span>Добавить первого питомца</span>
          </button>
        </div>
      </div>
    );
  }

  const activeProgram = activePet.activeProgramId
    ? PROGRAMS_BY_ID[activePet.activeProgramId]
    : undefined;
  const enrollment = activeProgram
    ? state.enrollments.find(
        (item) => item.petId === activePet.id && item.programId === activeProgram.id,
      )
    : undefined;
  const programProgress = activeProgram
    ? getProgramProgress(enrollment, activeProgram)
    : null;
  const nextLesson = programProgress?.nextLesson ?? null;
  const nextExercise = nextLesson ? EXERCISES_BY_ID[nextLesson.exerciseId] : undefined;

  const petMastery = state.mastery
    .filter((rec) => rec.petId === activePet.id && rec.status !== 'not_started')
    .sort((a, b) => MASTERY_STATUS_ORDER[a.status] - MASTERY_STATUS_ORDER[b.status]);

  const filteredMastery =
    masteryFilter === 'all'
      ? petMastery
      : petMastery.filter((rec) => rec.status === masteryFilter);

  const handleConfirmDelete = (pet: Pet) => {
    deletePet(pet.id);
    setConfirmDeleteId(null);
    showToast(`Профиль «${pet.name}» удалён`, 'info');
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Питомцы</h1>
          <p className="page-subtitle">
            Карточки животных, особенности мотивации и карта освоенных навыков
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onAddPet}>
          <IconPlus size={18} />
          <span>Добавить питомца</span>
        </button>
      </div>

      <div className="pets-layout">
        {/* Список карточек слева */}
        <div className="pets-grid" aria-label="Список питомцев">
          {state.pets.map((pet) => (
            <PetCard
              key={pet.id}
              pet={pet}
              isSelected={pet.id === activePet.id}
              onSelect={() => {
                setConfirmDeleteId(null);
                selectPet(pet.id);
              }}
              onEdit={() => onEditPet(pet)}
            />
          ))}
        </div>

        {/* Детальная карточка выбранного питомца справа */}
        <section className="pet-dossier" aria-label={`Карточка питомца ${activePet.name}`}>
          <div className="pet-dossier-header">
            <img src={activePet.avatarUrl} alt={activePet.name} className="avatar avatar-xl" />

            <div style={{ flex: 1, minWidth: '200px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '1.6rem' }}>{activePet.name}</h2>
                {activePet.isDemo && <span className="badge badge-neutral">Демо-профиль</span>}
              </div>

              <p style={{ marginTop: '4px', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                {SPECIES_LABELS[activePet.species]}
                {activePet.breed ? ` · ${activePet.breed}` : ''}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onEditPet(activePet)}
                >
                  <IconEdit size={15} />
                  <span>Редактировать карточку</span>
                </button>

                {confirmDeleteId !== activePet.id ? (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setConfirmDeleteId(activePet.id)}
                  >
                    <IconTrash size={15} />
                    <span>Удалить питомца</span>
                  </button>
                ) : (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--danger-soft)',
                      border: '1px solid var(--danger)',
                    }}
                  >
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--danger)' }}>
                      Удалить «{activePet.name}»?
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleConfirmDelete(activePet)}
                    >
                      Подтвердить
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      Отмена
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pet-meta-grid">
            <div className="pet-meta-item">
              <span>Возраст</span>
              <strong>{formatAgeRu(activePet.birthDate)}</strong>
            </div>
            <div className="pet-meta-item">
              <span>Вес и пол</span>
              <strong>
                {[
                  activePet.weightKg !== undefined ? `${activePet.weightKg} кг` : null,
                  activePet.gender === 'male'
                    ? 'Мальчик'
                    : activePet.gender === 'female'
                      ? 'Девочка'
                      : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Не указаны'}
              </strong>
            </div>
            <div className="pet-meta-item">
              <span>Уровень подготовки</span>
              <strong>{LEVEL_LABELS[activePet.skillLevel]}</strong>
            </div>
          </div>

          {/* Мотивация и заметки */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <span className="form-label" style={{ display: 'block', marginBottom: '6px' }}>
                Мотивация
              </span>
              <div className="chip-group">
                {activePet.motivations.length > 0 ? (
                  activePet.motivations.map((tag) => (
                    <span key={tag} className="badge badge-pine">
                      {MOTIVATION_LABELS[tag]}
                    </span>
                  ))
                ) : (
                  <span className="badge badge-neutral">Не выбрана</span>
                )}
              </div>
            </div>

            {activePet.favoriteTreat && (
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <strong>Любимое лакомство:</strong> {activePet.favoriteTreat}
              </p>
            )}

            {activePet.notes && (
              <div className="card-muted" style={{ padding: '12px 14px' }}>
                <span
                  style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    marginBottom: '4px',
                  }}
                >
                  Заметки владельца и кинолога
                </span>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                  {activePet.notes}
                </p>
              </div>
            )}
          </div>

          <hr className="divider" />

          {/* Активная программа */}
          <div>
            <h3 className="section-title" style={{ marginBottom: '10px' }}>
              Активная программа
            </h3>

            {activeProgram && programProgress ? (
              <div className="card-muted">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '1rem' }}>{activeProgram.title}</strong>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Пройдено {programProgress.completedCount} из {programProgress.totalCount}{' '}
                      {pluralizeRu(programProgress.totalCount, 'урока', 'уроков', 'уроков')} (
                      {programProgress.percent}%)
                    </p>
                  </div>
                  <span className="badge badge-pine" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {programProgress.percent}%
                  </span>
                </div>

                <div className="progress-track" style={{ marginTop: '10px' }}>
                  <div
                    className="progress-fill"
                    style={{ width: `${programProgress.percent}%` }}
                  />
                </div>

                {nextLesson && nextExercise && (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '10px' }}>
                    Следующий урок: <strong>{nextExercise.title}</strong> — {nextLesson.goal}
                  </p>
                )}

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                  {nextLesson && nextExercise && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        onStartSession({
                          petId: activePet.id,
                          exerciseId: nextExercise.id,
                          programId: activeProgram.id,
                          lessonId: nextLesson.id,
                        })
                      }
                    >
                      <IconPlay size={14} />
                      <span>Начать урок</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onNavigate('programs')}
                  >
                    <IconCompass size={14} />
                    <span>Перейти к программе</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="card-muted" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  Программа обучения пока не выбрана
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onNavigate('programs')}
                >
                  <IconCompass size={14} />
                  <span>Выбрать программу</span>
                </button>
              </div>
            )}
          </div>

          <hr className="divider" />

          {/* Карта освоенных навыков */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
                marginBottom: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <IconAward size={18} />
                <h3 className="section-title" style={{ margin: 0 }}>
                  Карта освоенных навыков
                </h3>
              </div>

              <div className="chip-group" role="group" aria-label="Фильтр навыков по статусу">
                {MASTERY_FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`chip${masteryFilter === opt.value ? ' active' : ''}`}
                    onClick={() => setMasteryFilter(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredMastery.length === 0 ? (
              <div className="card-muted">
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  {petMastery.length === 0
                    ? 'Пока нет отработанных команд — запустите первую тренировку из библиотеки или программы.'
                    : 'Нет навыков с выбранным статусом.'}
                </p>
                {petMastery.length === 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: '10px' }}
                    onClick={() => onNavigate('library')}
                  >
                    Открыть библиотеку упражнений
                  </button>
                )}
              </div>
            ) : (
              <div className="mastery-grid">
                {filteredMastery.map((record) => {
                  const exercise = EXERCISES_BY_ID[record.exerciseId];
                  if (!exercise) return null;
                  const selectId = `pet-mastery-${activePet.id}-${record.exerciseId}`;

                  return (
                    <div
                      key={record.exerciseId}
                      className="mastery-pill"
                      style={{ flexDirection: 'column', alignItems: 'stretch' }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: '8px',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ fontSize: '0.94rem', display: 'block' }}>
                            {exercise.title}
                          </strong>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {record.totalSessions}{' '}
                            {pluralizeRu(record.totalSessions, 'сессия', 'сессии', 'сессий')} ·
                            лучший результат {record.bestSuccessRate}%
                          </span>
                        </div>
                        <span className={`badge ${MASTERY_BADGE_CLASS[record.status]}`}>
                          {MASTERY_LABELS[record.status]}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginTop: '10px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <label htmlFor={selectId} className="sr-only">
                          Статус освоения навыка {exercise.title}
                        </label>
                        <select
                          id={selectId}
                          className="select"
                          style={{ minHeight: '34px', padding: '5px 10px', fontSize: '0.82rem', flex: 1 }}
                          value={record.status}
                          onChange={(event) =>
                            setMasteryStatus(
                              activePet.id,
                              record.exerciseId,
                              event.target.value as MasteryStatus,
                            )
                          }
                        >
                          <option value="learning">{MASTERY_LABELS.learning}</option>
                          <option value="practicing">{MASTERY_LABELS.practicing}</option>
                          <option value="mastered">{MASTERY_LABELS.mastered}</option>
                          <option value="not_started">{MASTERY_LABELS.not_started}</option>
                        </select>

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            onStartSession({
                              petId: activePet.id,
                              exerciseId: record.exerciseId,
                            })
                          }
                        >
                          <IconPlay size={13} />
                          <span>Повторить</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
