import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { MotivationTag, Pet, PetSpecies, SkillLevel } from '../types/domain';
import { useApp } from '../store/AppContext';
import { compressImageFile } from '../store/storage';
import {
  AVATAR_PRESETS,
  CAT_BREEDS,
  DOG_BREEDS,
  OTHER_SPECIES_EXAMPLES,
} from '../data/breeds';
import { PROGRAMS } from '../data/programs';
import {
  DEFAULT_AVATARS,
  LEVEL_LABELS,
  MOTIVATION_LABELS,
  SPECIES_LABELS,
} from '../utils/formatters';
import { IconCamera, IconCheck, IconClose } from './Icons';

export interface PetFormModalProps {
  isOpen: boolean;
  initialPet?: Pet | null;
  onClose: () => void;
  onSaved?: (pet: Pet) => void;
}

const ALL_SPECIES: PetSpecies[] = ['dog', 'cat', 'other'];
const ALL_LEVELS: SkillLevel[] = ['beginner', 'intermediate', 'advanced'];
const ALL_MOTIVATIONS: MotivationTag[] = ['treats', 'toys', 'praise', 'play', 'sniffing'];
const DEFAULT_AVATAR_SET = new Set(Object.values(DEFAULT_AVATARS));

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function PetFormModal(props: PetFormModalProps) {
  if (!props.isOpen) {
    return null;
  }

  return (
    <PetFormDialog
      key={props.initialPet?.id ?? 'new'}
      initialPet={props.initialPet}
      onClose={props.onClose}
      onSaved={props.onSaved}
    />
  );
}

function PetFormDialog({
  initialPet,
  onClose,
  onSaved,
}: Omit<PetFormModalProps, 'isOpen'>) {
  const { addPet, updatePet, enrollInProgram, showToast } = useApp();

  const [species, setSpecies] = useState<PetSpecies>(initialPet?.species ?? 'dog');
  const [name, setName] = useState(initialPet?.name ?? '');
  const [breed, setBreed] = useState(initialPet?.breed ?? '');
  const [birthDate, setBirthDate] = useState(initialPet?.birthDate ?? '');
  const [weightInput, setWeightInput] = useState(
    initialPet?.weightKg !== undefined ? String(initialPet.weightKg) : '',
  );
  const [gender, setGender] = useState<'male' | 'female' | ''>(initialPet?.gender ?? '');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(
    initialPet?.skillLevel ?? 'beginner',
  );
  const [motivations, setMotivations] = useState<MotivationTag[]>(
    initialPet && initialPet.motivations.length > 0
      ? initialPet.motivations
      : initialPet
        ? ['treats']
        : ['treats', 'praise'],
  );
  const [favoriteTreat, setFavoriteTreat] = useState(initialPet?.favoriteTreat ?? '');
  const [activeProgramId, setActiveProgramId] = useState(
    initialPet ? (initialPet.activeProgramId ?? '') : 'puppy-basics',
  );
  const [notes, setNotes] = useState(initialPet?.notes ?? '');
  const [avatarUrl, setAvatarUrl] = useState(
    initialPet
      ? initialPet.avatarUrl || DEFAULT_AVATARS[initialPet.species]
      : DEFAULT_AVATARS.dog,
  );

  const [nameError, setNameError] = useState<string | null>(null);
  const [weightError, setWeightError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const breedSuggestions =
    species === 'dog'
      ? DOG_BREEDS
      : species === 'cat'
        ? CAT_BREEDS
        : OTHER_SPECIES_EXAMPLES;

  const sortedPrograms = [...PROGRAMS].sort((a, b) => {
    const aFit = a.species.includes(species) ? 0 : 1;
    const bFit = b.species.includes(species) ? 0 : 1;
    return aFit - bFit;
  });

  const handleSpeciesChange = (nextSpecies: PetSpecies) => {
    setSpecies(nextSpecies);
    if (!initialPet || DEFAULT_AVATAR_SET.has(avatarUrl)) {
      setAvatarUrl(DEFAULT_AVATARS[nextSpecies]);
    }
    if (!initialPet) {
      if (nextSpecies === 'dog') {
        setActiveProgramId('puppy-basics');
      } else {
        setActiveProgramId('gentle-cats-pets');
      }
    }
  };

  const toggleMotivation = (tag: MotivationTag) => {
    setMotivations((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setIsCompressing(true);
    try {
      const compressed = await compressImageFile(file, 256);
      setAvatarUrl(compressed);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Не удалось обработать изображение.',
      );
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError('Введите кличку питомца.');
      return;
    }
    setNameError(null);

    let parsedWeight: number | undefined;
    const trimmedWeight = weightInput.trim().replace(',', '.');
    if (trimmedWeight.length > 0) {
      const num = Number(trimmedWeight);
      if (!Number.isFinite(num) || num <= 0 || num > 300) {
        setWeightError('Укажите корректный вес в килограммах (например, 8.5).');
        return;
      }
      parsedWeight = Math.round(num * 10) / 10;
    }
    setWeightError(null);

    const normalizedProgramId = activeProgramId.trim() || undefined;
    const normalizedMotivations: MotivationTag[] =
      motivations.length > 0 ? motivations : ['treats'];

    if (initialPet) {
      const updatedPet: Pet = {
        ...initialPet,
        name: trimmedName,
        species,
        breed: breed.trim(),
        birthDate: birthDate.trim() || undefined,
        weightKg: parsedWeight,
        gender: gender || undefined,
        avatarUrl,
        skillLevel,
        motivations: normalizedMotivations,
        favoriteTreat: favoriteTreat.trim() || undefined,
        notes: notes.trim() || undefined,
        activeProgramId: normalizedProgramId,
      };
      updatePet(updatedPet);
      if (normalizedProgramId && normalizedProgramId !== initialPet.activeProgramId) {
        enrollInProgram(updatedPet.id, normalizedProgramId);
      }
      showToast(`Карточка «${updatedPet.name}» обновлена`, 'success');
      onSaved?.(updatedPet);
      onClose();
      return;
    }

    const createdPet = addPet({
      name: trimmedName,
      species,
      breed: breed.trim(),
      birthDate: birthDate.trim() || undefined,
      weightKg: parsedWeight,
      gender: gender || undefined,
      avatarUrl,
      skillLevel,
      motivations: normalizedMotivations,
      favoriteTreat: favoriteTreat.trim() || undefined,
      notes: notes.trim() || undefined,
      activeProgramId: normalizedProgramId,
    });

    if (normalizedProgramId) {
      enrollInProgram(createdPet.id, normalizedProgramId);
    }

    showToast(`Питомец «${createdPet.name}» добавлен`, 'success');
    onSaved?.(createdPet);
    onClose();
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
        aria-labelledby="pet-form-modal-title"
      >
        <div className="modal-header">
          <div>
            <h2
              id="pet-form-modal-title"
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontSize: '1.35rem',
              }}
            >
              {initialPet ? `Редактировать профиль: ${initialPet.name}` : 'Новый питомец'}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Заполните карточку, чтобы подобрать подходящие упражнения и отслеживать прогресс
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label="Закрыть окно"
            onClick={onClose}
          >
            <IconClose size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {/* Вид животного */}
            <div className="form-field" style={{ marginBottom: '18px' }}>
              <span className="form-label">Вид животного</span>
              <div className="chip-group" role="group" aria-label="Вид животного">
                {ALL_SPECIES.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    className={`chip${species === sp ? ' active' : ''}`}
                    onClick={() => handleSpeciesChange(sp)}
                  >
                    {SPECIES_LABELS[sp]}
                  </button>
                ))}
              </div>
            </div>

            {/* Аватар и загрузка фото */}
            <div className="form-field" style={{ marginBottom: '18px' }}>
              <span className="form-label">Фотография или иллюстрация</span>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  flexWrap: 'wrap',
                  padding: '12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <img src={avatarUrl} alt="Выбранный аватар" className="avatar avatar-xl" />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minWidth: '220px' }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    {AVATAR_PRESETS.map((preset) => {
                      const active = avatarUrl === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setAvatarUrl(preset.url);
                            setUploadError(null);
                          }}
                          title={preset.label}
                          aria-label={preset.label}
                          aria-pressed={active}
                          style={{
                            padding: '3px',
                            borderRadius: '9999px',
                            border: active
                              ? '2px solid var(--accent-pine)'
                              : '2px solid transparent',
                            background: active ? 'var(--accent-pine-soft)' : 'transparent',
                            cursor: 'pointer',
                            display: 'inline-flex',
                          }}
                        >
                          <img src={preset.url} alt="" className="avatar avatar-md" />
                        </button>
                      );
                    })}

                    <label
                      htmlFor="pet-avatar-upload"
                      className="btn btn-secondary btn-sm"
                      style={{ cursor: 'pointer' }}
                    >
                      <IconCamera size={16} />
                      <span>{isCompressing ? 'Сжатие...' : 'Загрузить фото'}</span>
                    </label>
                    <input
                      id="pet-avatar-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      style={{
                        position: 'absolute',
                        width: '1px',
                        height: '1px',
                        overflow: 'hidden',
                        clip: 'rect(0 0 0 0)',
                      }}
                    />
                  </div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Фото автоматически сжимается до 256×256 для бережного хранения в браузере
                  </span>
                  {uploadError && <span className="form-error">{uploadError}</span>}
                </div>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="pet-name" className="form-label">
                  Кличка *
                </label>
                <input
                  id="pet-name"
                  type="text"
                  className="input"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (nameError) setNameError(null);
                  }}
                  placeholder="Например, Рекс или Марсель"
                  required
                />
                {nameError && <span className="form-error">{nameError}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="pet-breed" className="form-label">
                  Порода или вид
                </label>
                <input
                  id="pet-breed"
                  type="text"
                  className="input"
                  list="pet-breed-datalist"
                  value={breed}
                  onChange={(event) => setBreed(event.target.value)}
                  placeholder={
                    species === 'dog'
                      ? 'Например, Вельш-корги пемброк'
                      : species === 'cat'
                        ? 'Например, Британская короткошёрстная'
                        : 'Например, Декоративный кролик'
                  }
                />
                <datalist id="pet-breed-datalist">
                  {breedSuggestions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              <div className="form-field">
                <label htmlFor="pet-birthdate" className="form-label">
                  Дата рождения
                </label>
                <input
                  id="pet-birthdate"
                  type="date"
                  className="input"
                  value={birthDate}
                  max={getTodayDateString()}
                  onChange={(event) => setBirthDate(event.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="pet-weight" className="form-label">
                  Вес (кг)
                </label>
                <input
                  id="pet-weight"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="300"
                  className="input"
                  value={weightInput}
                  onChange={(event) => {
                    setWeightInput(event.target.value);
                    if (weightError) setWeightError(null);
                  }}
                  placeholder="Например, 11.4"
                />
                {weightError && <span className="form-error">{weightError}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="pet-gender" className="form-label">
                  Пол
                </label>
                <select
                  id="pet-gender"
                  className="select"
                  value={gender}
                  onChange={(event) =>
                    setGender(event.target.value as 'male' | 'female' | '')
                  }
                >
                  <option value="">Не указан</option>
                  <option value="male">Мальчик</option>
                  <option value="female">Девочка</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="pet-skill-level" className="form-label">
                  Уровень подготовки
                </label>
                <select
                  id="pet-skill-level"
                  className="select"
                  value={skillLevel}
                  onChange={(event) => setSkillLevel(event.target.value as SkillLevel)}
                >
                  {ALL_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {LEVEL_LABELS[lvl]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-field" style={{ marginTop: '16px' }}>
              <span className="form-label">Что лучше всего мотивирует питомца</span>
              <div className="chip-group" role="group" aria-label="Мотивация питомца">
                {ALL_MOTIVATIONS.map((tag) => {
                  const selected = motivations.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      className={`chip${selected ? ' active' : ''}`}
                      aria-pressed={selected}
                      onClick={() => toggleMotivation(tag)}
                    >
                      {selected && <IconCheck size={14} />}
                      <span>{MOTIVATION_LABELS[tag]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-grid" style={{ marginTop: '16px' }}>
              <div className="form-field">
                <label htmlFor="pet-favorite-treat" className="form-label">
                  Любимое лакомство или поощрение
                </label>
                <input
                  id="pet-favorite-treat"
                  type="text"
                  className="input"
                  value={favoriteTreat}
                  onChange={(event) => setFavoriteTreat(event.target.value)}
                  placeholder="Например, сублимированная индейка"
                />
              </div>

              <div className="form-field">
                <label htmlFor="pet-active-program" className="form-label">
                  Активная программа обучения
                </label>
                <select
                  id="pet-active-program"
                  className="select"
                  value={activeProgramId}
                  onChange={(event) => setActiveProgramId(event.target.value)}
                >
                  <option value="">Без программы (свободные занятия)</option>
                  {sortedPrograms.map((prog) => {
                    const fits = prog.species.includes(species);
                    return (
                      <option key={prog.id} value={prog.id}>
                        {prog.title}
                        {fits ? ' (подходит)' : ' (для других видов)'}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="form-field" style={{ marginTop: '16px' }}>
              <label htmlFor="pet-notes" className="form-label">
                Заметки о характере и особенностях
              </label>
              <textarea
                id="pet-notes"
                className="textarea"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Что помогает питомцу сосредоточиться, чего боится или на что отвлекается..."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" className="btn btn-primary" disabled={isCompressing}>
              {initialPet ? 'Сохранить изменения' : 'Создать профиль'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
