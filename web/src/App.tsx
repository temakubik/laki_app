import { useState, type ReactNode } from 'react';
import type { ActiveSessionConfig, ActiveTab, Pet } from './types/domain';
import { useApp } from './store/AppContext';
import { PetSwitcher } from './components/PetSwitcher';
import { PetFormModal } from './components/PetFormModal';
import { ExerciseModal } from './components/ExerciseModal';
import { Toast } from './components/Toast';
import { TodayView } from './views/TodayView';
import { PetsView } from './views/PetsView';
import { ProgramsView } from './views/ProgramsView';
import { LibraryView } from './views/LibraryView';
import { ProgressView } from './views/ProgressView';
import { SessionRunnerView } from './views/SessionRunnerView';
import {
  IconBook,
  IconChart,
  IconCompass,
  IconHeart,
  IconHome,
  IconPaw,
  IconVolume,
  IconVolumeOff,
} from './components/Icons';

interface NavItemConfig {
  id: ActiveTab;
  label: string;
  mobileLabel: string;
  renderIcon: () => ReactNode;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'today',
    label: 'Сегодня',
    mobileLabel: 'Сегодня',
    renderIcon: () => <IconHome size={19} />,
  },
  {
    id: 'pets',
    label: 'Питомцы',
    mobileLabel: 'Питомцы',
    renderIcon: () => <IconHeart size={19} />,
  },
  {
    id: 'programs',
    label: 'Программы',
    mobileLabel: 'Программы',
    renderIcon: () => <IconCompass size={19} />,
  },
  {
    id: 'library',
    label: 'База и гид',
    mobileLabel: 'База',
    renderIcon: () => <IconBook size={19} />,
  },
  {
    id: 'progress',
    label: 'Прогресс',
    mobileLabel: 'Прогресс',
    renderIcon: () => <IconChart size={19} />,
  },
];

export function App() {
  const { state, selectedPet, toggleSound, showToast } = useApp();

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [activeSession, setActiveSession] = useState<ActiveSessionConfig | null>(
    null
  );
  const [petModalState, setPetModalState] = useState<{
    isOpen: boolean;
    pet: Pet | null;
  }>({ isOpen: false, pet: null });
  const [exerciseModalId, setExerciseModalId] = useState<string | null>(null);
  const [pendingSessionConfig, setPendingSessionConfig] =
    useState<ActiveSessionConfig | null>(null);

  const handleOpenAddPet = () => {
    setPetModalState({ isOpen: true, pet: null });
  };

  const handleOpenEditPet = (pet: Pet) => {
    setPendingSessionConfig(null);
    setPetModalState({ isOpen: true, pet });
  };

  const handlePetModalClose = () => {
    setPendingSessionConfig(null);
    setPetModalState({ isOpen: false, pet: null });
  };

  const handlePetSaved = (savedPet: Pet) => {
    if (pendingSessionConfig) {
      const nextSession: ActiveSessionConfig = {
        ...pendingSessionConfig,
        petId: savedPet.id,
      };
      setPendingSessionConfig(null);
      setActiveSession(nextSession);
    }
  };

  const handleStartSession = (cfg: ActiveSessionConfig) => {
    setExerciseModalId(null);

    if (state.pets.length === 0) {
      setPendingSessionConfig(cfg);
      setPetModalState({ isOpen: true, pet: null });
      showToast(
        'Сначала добавьте питомца — тренировка запустится сразу после сохранения',
        'info'
      );
      return;
    }

    const hasTargetPet =
      Boolean(cfg.petId) && state.pets.some((p) => p.id === cfg.petId);
    const resolvedPetId = hasTargetPet
      ? cfg.petId
      : (selectedPet?.id ?? state.pets[0].id);

    setActiveSession({
      ...cfg,
      petId: resolvedPetId,
    });
  };

  return (
    <>
      {activeSession !== null ? (
        <SessionRunnerView
          config={activeSession}
          onExit={() => setActiveSession(null)}
          onComplete={() => setActiveSession(null)}
        />
      ) : (
        <div className="app-shell">
          <aside className="sidebar" aria-label="Боковая панель">
            <div className="sidebar-brand">
              <div className="sidebar-brand-mark" aria-hidden="true">
                <IconPaw size={20} />
              </div>
              <div>
                <strong className="sidebar-brand-title">Лапка</strong>
                <span className="sidebar-brand-subtitle">Дневник дрессировки</span>
              </div>
            </div>

            <PetSwitcher
              onAddPet={handleOpenAddPet}
              onOpenPets={() => setActiveTab('pets')}
            />

            <nav className="sidebar-nav" aria-label="Основная навигация">
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setActiveTab(item.id)}
                  >
                    {item.renderIcon()}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="sidebar-footer">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={toggleSound}
                aria-pressed={state.soundEnabled}
                style={{ justifyContent: 'flex-start' }}
              >
                {state.soundEnabled ? (
                  <>
                    <IconVolume size={17} /> Звук кликера вкл
                  </>
                ) : (
                  <>
                    <IconVolumeOff size={17} /> Звук кликера выкл
                  </>
                )}
              </button>
            </div>
          </aside>

          <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <header className="mobile-header">
              <div className="sidebar-brand" style={{ padding: 0 }}>
                <div className="sidebar-brand-mark" aria-hidden="true">
                  <IconPaw size={18} />
                </div>
                <strong className="sidebar-brand-title">Лапка</strong>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <PetSwitcher
                  onAddPet={handleOpenAddPet}
                  onOpenPets={() => setActiveTab('pets')}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-icon btn-sm"
                  onClick={toggleSound}
                  aria-label={
                    state.soundEnabled ? 'Выключить звук кликера' : 'Включить звук кликера'
                  }
                  aria-pressed={state.soundEnabled}
                >
                  {state.soundEnabled ? (
                    <IconVolume size={18} />
                  ) : (
                    <IconVolumeOff size={18} />
                  )}
                </button>
              </div>
            </header>

            <main className="main-content">
              {activeTab === 'today' && (
                <TodayView
                  onStartSession={handleStartSession}
                  onNavigate={setActiveTab}
                  onAddPet={handleOpenAddPet}
                  onOpenExercise={setExerciseModalId}
                />
              )}
              {activeTab === 'pets' && (
                <PetsView
                  onAddPet={handleOpenAddPet}
                  onEditPet={handleOpenEditPet}
                  onStartSession={handleStartSession}
                  onNavigate={setActiveTab}
                />
              )}
              {activeTab === 'programs' && (
                <ProgramsView
                  onStartSession={handleStartSession}
                  onOpenExercise={setExerciseModalId}
                />
              )}
              {activeTab === 'library' && (
                <LibraryView
                  onStartSession={handleStartSession}
                  onOpenExercise={setExerciseModalId}
                />
              )}
              {activeTab === 'progress' && (
                <ProgressView
                  onStartSession={handleStartSession}
                  onNavigate={setActiveTab}
                />
              )}
            </main>
          </div>

          <nav className="mobile-bottom-nav" aria-label="Мобильная навигация">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                >
                  {item.renderIcon()}
                  <span>{item.mobileLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      <PetFormModal
        isOpen={petModalState.isOpen}
        initialPet={petModalState.pet}
        onClose={handlePetModalClose}
        onSaved={handlePetSaved}
      />

      <ExerciseModal
        exerciseId={exerciseModalId}
        onClose={() => setExerciseModalId(null)}
        onStartSession={handleStartSession}
      />

      <Toast />
    </>
  );
}

export default App;
