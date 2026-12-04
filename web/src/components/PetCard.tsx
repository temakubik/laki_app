import type { KeyboardEvent } from 'react';
import type { Pet } from '../types/domain';
import { useApp } from '../store/AppContext';
import { computePetStreak, getPetMasterySummary, getProgramProgress } from '../store/stats';
import { PROGRAMS_BY_ID } from '../data/programs';
import { formatAgeRu, LEVEL_LABELS, pluralizeRu, SPECIES_LABELS } from '../utils/formatters';
import { IconAward, IconEdit, IconFlame } from './Icons';

export interface PetCardProps {
  pet: Pet;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
}

export function PetCard({ pet, isSelected, onSelect, onEdit }: PetCardProps) {
  const { state } = useApp();

  const streak = computePetStreak(state.sessions, pet.id);
  const masterySummary = getPetMasterySummary(state.mastery, pet.id);

  const activeProgram = pet.activeProgramId ? PROGRAMS_BY_ID[pet.activeProgramId] : undefined;
  const enrollment = activeProgram
    ? state.enrollments.find((e) => e.petId === pet.id && e.programId === activeProgram.id)
    : undefined;
  const programProgress = activeProgram ? getProgramProgress(enrollment, activeProgram) : null;

  const handleCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect();
    }
  };

  return (
    <article
      className={`pet-card${isSelected ? ' selected' : ''}`}
      onClick={onSelect}
      onKeyDown={handleCardKeyDown}
      tabIndex={0}
      aria-pressed={isSelected}
      style={{ alignItems: 'flex-start' }}
    >
      <img src={pet.avatarUrl} alt={pet.name} className="avatar avatar-lg" />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
            <h3
              style={{
                margin: 0,
                fontSize: '1.08rem',
                fontFamily: 'var(--font-display)',
                color: 'var(--text-primary)',
              }}
            >
              {pet.name}
            </h3>
            {pet.isDemo && <span className="badge badge-neutral">Демо</span>}
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm btn-icon"
            aria-label={`Редактировать карточку питомца ${pet.name}`}
            title="Редактировать карточку"
            onClick={(event) => {
              event.stopPropagation();
              onEdit();
            }}
          >
            <IconEdit size={16} />
          </button>
        </div>

        <p
          style={{
            margin: '3px 0 0',
            fontSize: '0.86rem',
            color: 'var(--text-secondary)',
          }}
        >
          {SPECIES_LABELS[pet.species]}
          {pet.breed ? ` · ${pet.breed}` : ''}
        </p>

        <p
          style={{
            margin: '2px 0 0',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
          }}
        >
          {formatAgeRu(pet.birthDate)} · {LEVEL_LABELS[pet.skillLevel]}
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            marginTop: '10px',
          }}
        >
          <span className={`badge ${streak.currentStreak > 0 ? 'badge-amber' : 'badge-neutral'}`}>
            <IconFlame size={13} />
            {streak.currentStreak} {pluralizeRu(streak.currentStreak, 'день', 'дня', 'дней')}
          </span>
          <span className={`badge ${masterySummary.mastered > 0 ? 'badge-pine' : 'badge-neutral'}`}>
            <IconAward size={13} />
            Освоено: {masterySummary.mastered}
          </span>
        </div>

        {activeProgram && programProgress && (
          <div style={{ marginTop: '10px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                marginBottom: '5px',
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {activeProgram.title}
              </span>
              <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                {programProgress.percent}%
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${programProgress.percent}%` }} />
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
