import { useEffect, useRef, useState } from 'react';
import { useApp } from '../store/AppContext';
import { SPECIES_LABELS } from '../utils/formatters';
import { IconCheck, IconChevronDown, IconPaw, IconPlus } from './Icons';

export interface PetSwitcherProps {
  onAddPet: () => void;
  onOpenPets: () => void;
}

export function PetSwitcher({ onAddPet, onOpenPets }: PetSwitcherProps) {
  const { state, selectedPet, selectPet } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectPet = (petId: string) => {
    selectPet(petId);
    setIsOpen(false);
  };

  return (
    <div className="pet-switcher" ref={containerRef}>
      <button
        type="button"
        className="pet-switcher-trigger"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={
          selectedPet ? `Выбранный питомец: ${selectedPet.name}` : 'Выбрать или добавить питомца'
        }
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {selectedPet ? (
          <>
            <img
              src={selectedPet.avatarUrl}
              alt={selectedPet.name}
              className="avatar avatar-sm"
            />
            <span className="pet-switcher-info">
              <span className="pet-switcher-name">{selectedPet.name}</span>
              <span className="pet-switcher-meta">
                {SPECIES_LABELS[selectedPet.species]}
                {selectedPet.breed ? ` · ${selectedPet.breed}` : ''}
              </span>
            </span>
          </>
        ) : (
          <>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: '9999px',
                background: 'var(--accent-pine-soft)',
                color: 'var(--accent-pine)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <IconPaw size={16} />
            </span>
            <span className="pet-switcher-info">
              <span className="pet-switcher-name">Добавить питомца</span>
            </span>
          </>
        )}
        <IconChevronDown size={16} />
      </button>

      {isOpen && (
        <div className="pet-switcher-menu" role="listbox" aria-label="Список питомцев">
          {state.pets.map((pet) => {
            const isActive = pet.id === selectedPet?.id;
            return (
              <button
                key={pet.id}
                type="button"
                role="option"
                aria-selected={isActive}
                className={`pet-switcher-option${isActive ? ' active' : ''}`}
                onClick={() => handleSelectPet(pet.id)}
              >
                <img src={pet.avatarUrl} alt="" className="avatar avatar-sm" />
                <span className="pet-switcher-info">
                  <span className="pet-switcher-name">{pet.name}</span>
                  <span className="pet-switcher-meta">{SPECIES_LABELS[pet.species]}</span>
                </span>
                {isActive && <IconCheck size={16} />}
              </button>
            );
          })}

          {state.pets.length > 0 && <div className="divider" style={{ margin: '4px 0' }} />}

          <button
            type="button"
            className="pet-switcher-option"
            onClick={() => {
              setIsOpen(false);
              onAddPet();
            }}
          >
            <IconPlus size={16} />
            <span>Добавить питомца</span>
          </button>

          <button
            type="button"
            className="pet-switcher-option"
            onClick={() => {
              setIsOpen(false);
              onOpenPets();
            }}
          >
            <IconPaw size={16} />
            <span>Карточки питомцев</span>
          </button>
        </div>
      )}
    </div>
  );
}
