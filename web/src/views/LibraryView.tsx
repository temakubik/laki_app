import { useMemo, useState } from 'react';
import type {
  ActiveSessionConfig,
  ExerciseCategory,
  MasteryStatus,
  PetSpecies,
  SkillLevel,
} from '../types/domain';
import { useApp } from '../store/AppContext';
import { getPetMasteryForExercise } from '../store/stats';
import { EXERCISES } from '../data/exercises';
import { GUIDE_CHAPTERS } from '../data/guides';
import {
  CATEGORY_LABELS,
  LEVEL_LABELS,
  MASTERY_LABELS,
  SPECIES_LABELS,
  pluralizeRu,
} from '../utils/formatters';
import {
  IconBook,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconClose,
  IconPlay,
  IconSearch,
  IconSparkles,
  IconTarget,
} from '../components/Icons';

type LibraryTab = 'exercises' | 'guides';
type SpeciesFilter = 'all' | PetSpecies;
type CategoryFilter = 'all' | ExerciseCategory;
type DifficultyFilter = 'all' | SkillLevel;

const SPECIES_OPTIONS: { id: SpeciesFilter; label: string }[] = [
  { id: 'all', label: 'Все виды' },
  { id: 'dog', label: SPECIES_LABELS.dog },
  { id: 'cat', label: SPECIES_LABELS.cat },
  { id: 'other', label: SPECIES_LABELS.other },
];

const CATEGORY_OPTIONS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'Все категории' },
  { id: 'obedience', label: CATEGORY_LABELS.obedience },
  { id: 'city', label: CATEGORY_LABELS.city },
  { id: 'tricks', label: CATEGORY_LABELS.tricks },
  { id: 'control', label: CATEGORY_LABELS.control },
  { id: 'care', label: CATEGORY_LABELS.care },
];

const DIFFICULTY_OPTIONS: { id: DifficultyFilter; label: string }[] = [
  { id: 'all', label: 'Любая сложность' },
  { id: 'beginner', label: LEVEL_LABELS.beginner },
  { id: 'intermediate', label: LEVEL_LABELS.intermediate },
  { id: 'advanced', label: LEVEL_LABELS.advanced },
];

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

export function LibraryView({
  onStartSession,
  onOpenExercise,
}: {
  onStartSession: (cfg: ActiveSessionConfig) => void;
  onOpenExercise: (exerciseId: string) => void;
}) {
  const { state, selectedPet } = useApp();
  const [activeTab, setActiveTab] = useState<LibraryTab>('exercises');

  const [searchQuery, setSearchQuery] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState<SpeciesFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');

  const sortedChapters = useMemo(
    () => [...GUIDE_CHAPTERS].sort((a, b) => a.order - b.order),
    []
  );
  const [activeChapterId, setActiveChapterId] = useState<string>(
    sortedChapters[0]?.id ?? ''
  );

  const availableCategories = useMemo(() => {
    const present = new Set(EXERCISES.map((ex) => ex.category));
    return CATEGORY_OPTIONS.filter((opt) => opt.id === 'all' || present.has(opt.id));
  }, []);

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EXERCISES.filter((ex) => {
      if (speciesFilter !== 'all' && !ex.species.includes(speciesFilter)) {
        return false;
      }
      if (categoryFilter !== 'all' && ex.category !== categoryFilter) {
        return false;
      }
      if (difficultyFilter !== 'all' && ex.difficulty !== difficultyFilter) {
        return false;
      }
      if (q) {
        const haystacks = [
          ex.title.toLowerCase(),
          ex.commandCue.toLowerCase(),
          ex.summary.toLowerCase(),
        ];
        if (!haystacks.some((text) => text.includes(q))) {
          return false;
        }
      }
      return true;
    });
  }, [searchQuery, speciesFilter, categoryFilter, difficultyFilter]);

  const activeChapterIndex = sortedChapters.findIndex((c) => c.id === activeChapterId);
  const activeChapter =
    sortedChapters[activeChapterIndex >= 0 ? activeChapterIndex : 0];
  const prevChapter =
    activeChapterIndex > 0 ? sortedChapters[activeChapterIndex - 1] : undefined;
  const nextChapter =
    activeChapterIndex >= 0 && activeChapterIndex < sortedChapters.length - 1
      ? sortedChapters[activeChapterIndex + 1]
      : undefined;

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    speciesFilter !== 'all' ||
    categoryFilter !== 'all' ||
    difficultyFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSpeciesFilter('all');
    setCategoryFilter('all');
    setDifficultyFilter('all');
  };

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1 className="page-title">База упражнений и гид</h1>
          <p className="page-subtitle">
            Пошаговые команды для собак, кошек и малых питомцев, а также основы гуманной дрессировки.
          </p>
        </div>
      </header>

      <div className="tab-switcher" role="tablist" aria-label="Разделы базы знаний">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'exercises'}
          className={`tab-btn ${activeTab === 'exercises' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}
          onClick={() => setActiveTab('exercises')}
        >
          <IconTarget size={17} />
          <span>Упражнения и команды</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'guides'}
          className={`tab-btn ${activeTab === 'guides' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}
          onClick={() => setActiveTab('guides')}
        >
          <IconBook size={17} />
          <span>Как дрессировать</span>
        </button>
      </div>

      {activeTab === 'exercises' ? (
        <section
          aria-label="Каталог упражнений"
          style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div className="search-box">
                <label htmlFor="library-exercise-search" className="sr-only">
                  Поиск упражнений по названию, команде или описанию
                </label>
                <IconSearch size={18} />
                <input
                  id="library-exercise-search"
                  type="search"
                  className="input"
                  placeholder="Поиск по названию, команде или описанию..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>

              {searchQuery && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSearchQuery('')}
                >
                  <IconClose size={15} />
                  <span>Очистить</span>
                </button>
              )}
            </div>

            <div className="filter-bar" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
              <div className="chip-group" role="group" aria-label="Фильтр по виду">
                {SPECIES_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`chip ${speciesFilter === opt.id ? 'active' : ''}`}
                    onClick={() => setSpeciesFilter(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="chip-group" role="group" aria-label="Фильтр по категории">
                {availableCategories.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`chip ${categoryFilter === opt.id ? 'active' : ''}`}
                    onClick={() => setCategoryFilter(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="chip-group" role="group" aria-label="Фильтр по сложности">
                {DIFFICULTY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`chip ${difficultyFilter === opt.id ? 'active' : ''}`}
                    onClick={() => setDifficultyFilter(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                fontSize: 'var(--text-sm)',
                color: 'var(--text-secondary)',
              }}
            >
              <span>
                Найдено: <strong>{filteredExercises.length}</strong>{' '}
                {pluralizeRu(
                  filteredExercises.length,
                  'упражнение',
                  'упражнения',
                  'упражнений'
                )}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={resetFilters}
                >
                  Сбросить фильтры
                </button>
              )}
            </div>
          </div>

          {filteredExercises.length === 0 ? (
            <div className="empty-state">
              <IconSearch size={32} />
              <h2>Подходящих упражнений не найдено</h2>
              <p>Попробуйте изменить поисковый запрос или снять часть фильтров.</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetFilters}
              >
                Показать все упражнения
              </button>
            </div>
          ) : (
            <div className="exercises-grid">
              {filteredExercises.map((exercise) => {
                const mastery = selectedPet
                  ? getPetMasteryForExercise(state.mastery, selectedPet.id, exercise.id)
                  : undefined;
                const masteryStatus: MasteryStatus = mastery?.status ?? 'not_started';

                return (
                  <article key={exercise.id} className="exercise-card">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div className="chip-group">
                        <span className="badge badge-neutral">
                          {CATEGORY_LABELS[exercise.category]}
                        </span>
                        <span className="badge badge-neutral">
                          {LEVEL_LABELS[exercise.difficulty]}
                        </span>
                        {selectedPet && (
                          <span className={`badge ${getMasteryBadgeClass(masteryStatus)}`}>
                            {MASTERY_LABELS[masteryStatus]}
                          </span>
                        )}
                      </div>

                      <h2 style={{ fontSize: '1.2rem' }}>{exercise.title}</h2>
                      <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                        {exercise.summary}
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div
                        style={{
                          padding: '8px 11px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-subtle)',
                          border: '1px solid var(--border-hairline)',
                          fontSize: 'var(--text-xs)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Команда: <strong style={{ color: 'var(--text-primary)' }}>{exercise.commandCue}</strong>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: 'var(--text-xs)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <IconClock size={14} /> ~{exercise.recommendedDurationMin} мин
                        </span>
                        <span>·</span>
                        <span>
                          {exercise.recommendedReps}{' '}
                          {pluralizeRu(
                            exercise.recommendedReps,
                            'повтор',
                            'повтора',
                            'повторов'
                          )}
                        </span>
                        <span>·</span>
                        <span>
                          {exercise.species.map((s) => SPECIES_LABELS[s]).join(', ')}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '2px' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenExercise(exercise.id)}
                        >
                          Подробнее
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            onStartSession({
                              petId: selectedPet?.id ?? state.pets[0]?.id ?? '',
                              exerciseId: exercise.id,
                            })
                          }
                        >
                          <IconPlay size={15} />
                          <span>Тренировать</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section aria-label="Руководство по дрессировке" className="guides-layout">
          <nav className="guide-nav" aria-label="Главы руководства">
            {sortedChapters.map((chapter) => {
              const isActive = chapter.id === activeChapter?.id;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  className={`guide-nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveChapterId(chapter.id)}
                >
                  <span
                    className={`badge ${isActive ? 'badge-pine' : 'badge-neutral'}`}
                    style={{ flexShrink: 0 }}
                  >
                    {chapter.order}
                  </span>
                  <span
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                      minWidth: 0,
                    }}
                  >
                    <span>{chapter.title}</span>
                    <small style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontWeight: 500 }}>
                      {chapter.readTimeMin} мин чтения
                    </small>
                  </span>
                </button>
              );
            })}
          </nav>

          {activeChapter && (
            <article className="guide-article">
              <div className="chip-group">
                <span className="badge badge-pine">
                  Глава {activeChapter.order} из {sortedChapters.length}
                </span>
                <span className="badge badge-neutral">
                  <IconClock size={14} />
                  <span>{activeChapter.readTimeMin} мин чтения</span>
                </span>
              </div>

              <div>
                <h2>{activeChapter.title}</h2>
                <p style={{ marginTop: '6px', color: 'var(--text-secondary)' }}>
                  {activeChapter.subtitle}
                </p>
              </div>

              <div className="guide-callout">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 700,
                    color: 'var(--accent-pine)',
                    marginBottom: '6px',
                  }}
                >
                  <IconSparkles size={16} />
                  <span>Главный вывод</span>
                </div>
                <p>{activeChapter.keyTakeaway}</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {activeChapter.sections.map((section, idx) => (
                  <section key={idx}>
                    <h3>{section.heading}</h3>
                    <p style={{ color: 'var(--text-secondary)' }}>{section.body}</p>
                    {section.bullets && section.bullets.length > 0 && (
                      <ul>
                        {section.bullets.map((bullet, bIdx) => (
                          <li key={bIdx}>{bullet}</li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))}
              </div>

              {(activeChapter.doList?.length || activeChapter.dontList?.length) && (
                <div className="do-dont-grid">
                  {activeChapter.doList && activeChapter.doList.length > 0 && (
                    <div className="do-box">
                      <h3
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '7px',
                          color: 'var(--accent-pine)',
                        }}
                      >
                        <IconCheck size={17} />
                        <span>Делайте так</span>
                      </h3>
                      <ul>
                        {activeChapter.doList.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activeChapter.dontList && activeChapter.dontList.length > 0 && (
                    <div className="dont-box">
                      <h3
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '7px',
                          color: 'hsl(18, 66%, 38%)',
                        }}
                      >
                        <IconClose size={17} />
                        <span>Чего избегать</span>
                      </h3>
                      <ul>
                        {activeChapter.dontList.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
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
                  paddingTop: '12px',
                  borderTop: '1px solid var(--border-hairline)',
                }}
              >
                {prevChapter ? (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setActiveChapterId(prevChapter.id)}
                  >
                    <IconChevronLeft size={17} />
                    <span>Глава {prevChapter.order}</span>
                  </button>
                ) : (
                  <span />
                )}

                {nextChapter && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setActiveChapterId(nextChapter.id)}
                  >
                    <span>Следующая глава</span>
                    <IconChevronRight size={17} />
                  </button>
                )}
              </div>
            </article>
          )}
        </section>
      )}
    </div>
  );
}
