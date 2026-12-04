import { useState } from 'react';
import type { ChangeEvent } from 'react';
import type { ActiveSessionConfig, ActiveTab, MasteryStatus } from '../types/domain';
import { useApp } from '../store/AppContext';
import { computePetStreak, getDailyActivity } from '../store/stats';
import { EXERCISES_BY_ID } from '../data/exercises';
import {
  CATEGORY_LABELS,
  formatDateRu,
  formatDurationRu,
  MASTERY_LABELS,
  pluralizeRu,
  SPECIES_LABELS,
} from '../utils/formatters';
import { ActivityChart } from '../components/ActivityChart';
import {
  IconAward,
  IconClock,
  IconDownload,
  IconFlame,
  IconPlay,
  IconRotateCcw,
  IconTarget,
  IconTrash,
  IconUpload,
} from '../components/Icons';

export interface ProgressViewProps {
  onStartSession: (cfg: ActiveSessionConfig) => void;
  onNavigate: (tab: ActiveTab) => void;
}

const SKILL_STATUS_ORDER: Record<MasteryStatus, number> = {
  mastered: 0,
  practicing: 1,
  learning: 2,
  not_started: 3,
};

const SKILL_BADGE_CLASS: Record<MasteryStatus, string> = {
  mastered: 'badge-pine',
  practicing: 'badge-amber',
  learning: 'badge-terracotta',
  not_started: 'badge-neutral',
};

function getTodayFileStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ProgressView({ onStartSession, onNavigate }: ProgressViewProps) {
  const {
    state,
    selectedPet,
    selectPet,
    deleteSession,
    exportBackupJson,
    importBackupJson,
    resetToDemo,
    showToast,
  } = useApp();

  const [skillFilter, setSkillFilter] = useState<'all' | 'mastered' | 'practicing' | 'learning'>(
    'all',
  );
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExportJson = () => {
    const jsonText = exportBackupJson();
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lapka-backup-${getTodayFileStamp()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Резервная копия JSON сохранена', 'success');
  };

  const handleImportJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const content = await file.text();
      const result = importBackupJson(content);
      if (result.ok) {
        showToast('Резервная копия успешно импортирована', 'success');
      } else {
        showToast(result.error ?? 'Не удалось импортировать файл JSON', 'warning');
      }
    } catch {
      showToast('Не удалось прочитать выбранный файл.', 'warning');
    }
  };

  const petSessions = selectedPet
    ? [...state.sessions]
        .filter((s) => s.petId === selectedPet.id)
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    : [];

  const streak = selectedPet
    ? computePetStreak(state.sessions, selectedPet.id)
    : { currentStreak: 0, bestStreak: 0, trainedToday: false };

  const daily14 = selectedPet
    ? getDailyActivity(state.sessions, selectedPet.id, 14)
    : [];

  const totalDurationSec = petSessions.reduce((sum, s) => sum + s.durationSec, 0);
  const totalMinutes = Math.round(totalDurationSec / 60);
  const avgSuccessRate =
    petSessions.length > 0
      ? Math.round(
          petSessions.reduce((sum, s) => sum + s.successRate, 0) / petSessions.length,
        )
      : 0;

  const petSkills = selectedPet
    ? state.mastery
        .filter((rec) => rec.petId === selectedPet.id && rec.status !== 'not_started')
        .sort((a, b) => SKILL_STATUS_ORDER[a.status] - SKILL_STATUS_ORDER[b.status])
    : [];

  const filteredSkills =
    skillFilter === 'all'
      ? petSkills
      : petSkills.filter((rec) => rec.status === skillFilter);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Прогресс и журнал</h1>
          <p className="page-subtitle">
            {selectedPet
              ? `Динамика занятий, освоенные команды и история тренировок для питомца ${selectedPet.name}`
              : 'Статистика тренировок и резервное копирование данных'}
          </p>
        </div>

        {state.pets.length > 0 && (
          <div className="form-field" style={{ minWidth: '220px' }}>
            <label htmlFor="progress-pet-select" className="form-label">
              Питомец
            </label>
            <select
              id="progress-pet-select"
              className="select"
              value={selectedPet?.id ?? ''}
              onChange={(event) => selectPet(event.target.value || null)}
            >
              {state.pets.map((pet) => (
                <option key={pet.id} value={pet.id}>
                  {pet.name} ({SPECIES_LABELS[pet.species]})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {selectedPet ? (
        <>
          {/* 4 KPI-карточки */}
          <section className="kpi-row" aria-label="Сводные показатели">
            <div className="kpi-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-terracotta)' }}>
                <IconFlame size={16} />
                <span className="kpi-label">Текущий стрик</span>
              </div>
              <strong className="kpi-value">
                {streak.currentStreak}{' '}
                {pluralizeRu(streak.currentStreak, 'день', 'дня', 'дней')}
              </strong>
              <span className="kpi-label" style={{ fontWeight: 500 }}>
                Лучший результат: {streak.bestStreak}{' '}
                {pluralizeRu(streak.bestStreak, 'день', 'дня', 'дней')}
              </span>
            </div>

            <div className="kpi-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-pine)' }}>
                <IconAward size={16} />
                <span className="kpi-label">Всего тренировок</span>
              </div>
              <strong className="kpi-value">{petSessions.length}</strong>
              <span className="kpi-label" style={{ fontWeight: 500 }}>
                {pluralizeRu(
                  petSessions.length,
                  'запись в журнале',
                  'записи в журнале',
                  'записей в журнале',
                )}
              </span>
            </div>

            <div className="kpi-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-ochre)' }}>
                <IconTarget size={16} />
                <span className="kpi-label">Средняя успешность</span>
              </div>
              <strong className="kpi-value">
                {petSessions.length > 0 ? `${avgSuccessRate}%` : '—'}
              </strong>
              <span className="kpi-label" style={{ fontWeight: 500 }}>
                Чистые повторения без подсказки
              </span>
            </div>

            <div className="kpi-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-slate)' }}>
                <IconClock size={16} />
                <span className="kpi-label">Всего минут практики</span>
              </div>
              <strong className="kpi-value">{totalMinutes} мин</strong>
              <span className="kpi-label" style={{ fontWeight: 500 }}>
                Суммарно: {formatDurationRu(totalDurationSec)}
              </span>
            </div>
          </section>

          {/* График за 14 дней */}
          <ActivityChart data={daily14} />

          {/* Сетка навыков */}
          <section className="card" aria-label="Навыки и команды">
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
                  Навыки по статусу освоения
                </h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  Поддерживайте освоенные команды короткими повторениями
                </p>
              </div>

              <div className="chip-group" role="group" aria-label="Фильтр навыков">
                {(
                  [
                    { key: 'all', label: `Все (${petSkills.length})` },
                    { key: 'mastered', label: 'Освоено' },
                    { key: 'practicing', label: 'Закрепляем' },
                    { key: 'learning', label: 'Изучаем' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    className={`chip${skillFilter === tab.key ? ' active' : ''}`}
                    onClick={() => setSkillFilter(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredSkills.length === 0 ? (
              <div className="card-muted">
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  {petSkills.length === 0
                    ? 'Здесь появятся команды после первой сохранённой тренировки.'
                    : 'Навыков в этой категории пока нет.'}
                </p>
                {petSkills.length === 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: '10px' }}
                    onClick={() => onNavigate('library')}
                  >
                    Выбрать упражнение
                  </button>
                )}
              </div>
            ) : (
              <div className="mastery-grid">
                {filteredSkills.map((record) => {
                  const exercise = EXERCISES_BY_ID[record.exerciseId];
                  if (!exercise) return null;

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
                        <div>
                          <strong style={{ fontSize: '0.95rem', display: 'block' }}>
                            {exercise.title}
                          </strong>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {CATEGORY_LABELS[exercise.category]}
                          </span>
                        </div>
                        <span className={`badge ${SKILL_BADGE_CLASS[record.status]}`}>
                          {MASTERY_LABELS[record.status]}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          marginTop: '10px',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.8rem',
                            color: 'var(--text-secondary)',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          Лучший: {record.bestSuccessRate}% · {record.totalSessions}{' '}
                          {pluralizeRu(record.totalSessions, 'раз', 'раза', 'раз')}
                        </span>

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() =>
                            onStartSession({
                              petId: selectedPet.id,
                              exerciseId: record.exerciseId,
                            })
                          }
                        >
                          <IconPlay size={13} />
                          <span>Освежить</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Журнал тренировок */}
          <section className="card" aria-label="Журнал тренировок">
            <h2 className="section-title">Журнал тренировок</h2>

            {petSessions.length === 0 ? (
              <div className="card-muted">
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  Журнал для «{selectedPet.name}» пока пуст. Запустите первую короткую тренировку!
                </p>
              </div>
            ) : (
              <div className="session-log-list">
                {petSessions.map((session) => {
                  const exercise = EXERCISES_BY_ID[session.exerciseId];
                  const isConfirming = confirmDeleteSessionId === session.id;

                  return (
                    <article key={session.id} className="session-log-item">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '1rem' }}>
                            {exercise?.title ?? session.exerciseId}
                          </strong>
                          <span
                            className={`badge ${
                              session.successRate >= 80
                                ? 'badge-pine'
                                : session.successRate >= 55
                                  ? 'badge-amber'
                                  : 'badge-neutral'
                            }`}
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {session.successRate}% успеха
                          </span>
                          <span className="badge badge-neutral" style={{ fontVariantNumeric: 'tabular-nums' }}>
                            {formatDurationRu(session.durationSec)}
                          </span>
                        </div>

                        <p
                          style={{
                            fontSize: '0.84rem',
                            color: 'var(--text-secondary)',
                            marginTop: '4px',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {formatDateRu(session.startedAt)} · Успешно: {session.repsSuccess} · С
                          подсказкой: {session.repsAssisted} · Мимо: {session.repsMissed} · Фокус:{' '}
                          {session.focusRating}/5
                        </p>

                        {session.notes && (
                          <p
                            style={{
                              fontSize: '0.88rem',
                              color: 'var(--text-primary)',
                              marginTop: '6px',
                            }}
                          >
                            {session.notes}
                          </p>
                        )}
                      </div>

                      <div style={{ flexShrink: 0 }}>
                        {!isConfirming ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm btn-icon"
                            aria-label="Удалить запись о тренировке"
                            title="Удалить запись"
                            onClick={() => setConfirmDeleteSessionId(session.id)}
                          >
                            <IconTrash size={15} />
                          </button>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => {
                                deleteSession(session.id);
                                setConfirmDeleteSessionId(null);
                                showToast('Запись о тренировке удалена', 'info');
                              }}
                            >
                              Удалить
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setConfirmDeleteSessionId(null)}
                            >
                              Отмена
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="empty-state">
          <h2>Нет выбранного питомца</h2>
          <p>
            Выберите или добавьте питомца, чтобы видеть графики активности и журнал тренировок.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('pets')}
          >
            Перейти к питомцам
          </button>
        </div>
      )}

      {/* Панель резервного копирования */}
      <section className="backup-bar" aria-label="Резервное копирование данных">
        <div>
          <h2 className="section-title" style={{ margin: 0 }}>
            Резервное копирование и перенос данных
          </h2>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Сохраняйте дневник в JSON-файл (формат v1) для надёжного бэкапа и будущего переноса в
            Android-приложение «Лапка».
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={handleExportJson}>
            <IconDownload size={16} />
            <span>Экспорт JSON</span>
          </button>

          <label
            htmlFor="backup-json-upload"
            className="btn btn-secondary"
            style={{ cursor: 'pointer' }}
          >
            <IconUpload size={16} />
            <span>Импорт JSON</span>
          </label>
          <input
            id="backup-json-upload"
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            style={{
              position: 'absolute',
              width: '1px',
              height: '1px',
              overflow: 'hidden',
              clip: 'rect(0 0 0 0)',
            }}
          />

          {!confirmReset ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setConfirmReset(true)}
            >
              <IconRotateCcw size={16} />
              <span>Сбросить к демо-данным</span>
            </button>
          ) : (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  resetToDemo();
                  setConfirmReset(false);
                }}
              >
                Подтвердить сброс
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setConfirmReset(false)}
              >
                Отмена
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
