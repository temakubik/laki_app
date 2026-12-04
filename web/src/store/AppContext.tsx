import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { PROGRAMS_BY_ID } from '../data/programs';
import { createSeedState } from '../data/seed';
import type {
  AppState,
  MasteryRecord,
  MasteryStatus,
  Pet,
  ProgramEnrollment,
  TrainingProgram,
  TrainingSession,
} from '../types/domain';
import { computeSuccessRate, suggestMasteryStatus } from './stats';
import {
  CURRENT_SCHEMA_VERSION,
  loadStoredState,
  parseBackupJson,
  saveStoredState,
} from './storage';

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'warning';
}

export interface AppContextValue {
  state: AppState;
  selectedPet: Pet | null;
  toast: ToastMessage | null;
  showToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;
  selectPet: (petId: string | null) => void;
  addPet: (petInput: Omit<Pet, 'id' | 'createdAt'>) => Pet;
  updatePet: (pet: Pet) => void;
  deletePet: (petId: string) => void;
  enrollInProgram: (petId: string, programId: string) => void;
  logSession: (
    input: Omit<TrainingSession, 'id' | 'startedAt' | 'successRate'>,
    overrideMastery?: MasteryStatus,
  ) => TrainingSession;
  deleteSession: (sessionId: string) => void;
  setMasteryStatus: (petId: string, exerciseId: string, status: MasteryStatus) => void;
  toggleSound: () => void;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => { ok: boolean; error?: string };
  resetToDemo: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getOrderedLessons(program: TrainingProgram) {
  return [...program.lessons].sort((a, b) => a.week - b.week || a.order - b.order);
}

function ensureProgramEnrollment(
  enrollments: ProgramEnrollment[],
  petId: string,
  programId: string,
  startedAt: string,
): ProgramEnrollment[] {
  const program = PROGRAMS_BY_ID[programId];
  if (!program) {
    return enrollments;
  }
  const existing = enrollments.find(
    (item) => item.petId === petId && item.programId === programId,
  );
  if (existing) {
    return enrollments;
  }
  const ordered = getOrderedLessons(program);
  return [
    ...enrollments,
    {
      petId,
      programId,
      startedAt,
      completedLessonIds: [],
      currentLessonId: ordered[0]?.id ?? '',
    },
  ];
}

function loadInitialState(): AppState {
  const stored = loadStoredState();
  if (stored) {
    return stored;
  }
  return createSeedState();
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const isFirstMountRef = useRef(true);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'info' | 'warning' = 'info') => {
      if (toastTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: Date.now() + Math.floor(Math.random() * 1000),
        message,
        tone,
      });
      if (typeof window !== 'undefined') {
        toastTimerRef.current = window.setTimeout(() => {
          setToast(null);
          toastTimerRef.current = null;
        }, 3600);
      }
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const result = saveStoredState(state);
    if (!result.ok && result.quotaExceeded && !isFirstMountRef.current) {
      showToast(
        'Хранилище браузера заполнено. Экспортируйте резервную копию JSON или уменьшите размер фото.',
        'warning',
      );
    }
    isFirstMountRef.current = false;
  }, [state, showToast]);

  const selectedPet = useMemo(() => {
    if (!state.selectedPetId) {
      return null;
    }
    return state.pets.find((pet) => pet.id === state.selectedPetId) ?? null;
  }, [state.pets, state.selectedPetId]);

  const selectPet = useCallback((petId: string | null) => {
    setState((prev) => {
      if (petId === null) {
        return { ...prev, selectedPetId: null };
      }
      const exists = prev.pets.some((pet) => pet.id === petId);
      if (!exists) {
        return prev;
      }
      return { ...prev, selectedPetId: petId };
    });
  }, []);

  const addPet = useCallback((petInput: Omit<Pet, 'id' | 'createdAt'>): Pet => {
    const nowIso = new Date().toISOString();
    const newPet: Pet = {
      ...petInput,
      id: generateId('pet'),
      createdAt: nowIso,
    };

    setState((prev) => {
      const nextEnrollments = newPet.activeProgramId
        ? ensureProgramEnrollment(prev.enrollments, newPet.id, newPet.activeProgramId, nowIso)
        : prev.enrollments;

      return {
        ...prev,
        pets: [...prev.pets, newPet],
        selectedPetId: newPet.id,
        enrollments: nextEnrollments,
      };
    });

    return newPet;
  }, []);

  const updatePet = useCallback((updatedPet: Pet) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const nextPets = prev.pets.map((pet) =>
        pet.id === updatedPet.id ? updatedPet : pet,
      );
      const nextEnrollments = updatedPet.activeProgramId
        ? ensureProgramEnrollment(
            prev.enrollments,
            updatedPet.id,
            updatedPet.activeProgramId,
            nowIso,
          )
        : prev.enrollments;

      return {
        ...prev,
        pets: nextPets,
        enrollments: nextEnrollments,
      };
    });
  }, []);

  const deletePet = useCallback((petId: string) => {
    setState((prev) => {
      const nextPets = prev.pets.filter((pet) => pet.id !== petId);
      const nextSelectedPetId =
        prev.selectedPetId === petId ? (nextPets[0]?.id ?? null) : prev.selectedPetId;

      return {
        ...prev,
        pets: nextPets,
        selectedPetId: nextSelectedPetId,
        enrollments: prev.enrollments.filter((item) => item.petId !== petId),
        sessions: prev.sessions.filter((item) => item.petId !== petId),
        mastery: prev.mastery.filter((item) => item.petId !== petId),
      };
    });
  }, []);

  const enrollInProgram = useCallback((petId: string, programId: string) => {
    const program = PROGRAMS_BY_ID[programId];
    if (!program) {
      return;
    }
    const nowIso = new Date().toISOString();
    const orderedLessons = getOrderedLessons(program);

    setState((prev) => {
      const nextPets = prev.pets.map((pet) =>
        pet.id === petId ? { ...pet, activeProgramId: programId } : pet,
      );

      const existing = prev.enrollments.find(
        (item) => item.petId === petId && item.programId === programId,
      );

      let nextEnrollments: ProgramEnrollment[];
      if (!existing) {
        nextEnrollments = [
          ...prev.enrollments,
          {
            petId,
            programId,
            startedAt: nowIso,
            completedLessonIds: [],
            currentLessonId: orderedLessons[0]?.id ?? '',
          },
        ];
      } else {
        const completedSet = new Set(existing.completedLessonIds);
        const nextLesson =
          orderedLessons.find((lesson) => !completedSet.has(lesson.id)) ?? null;
        nextEnrollments = prev.enrollments.map((item) =>
          item.petId === petId && item.programId === programId
            ? { ...item, currentLessonId: nextLesson?.id ?? '' }
            : item,
        );
      }

      return {
        ...prev,
        pets: nextPets,
        enrollments: nextEnrollments,
      };
    });
  }, []);

  const logSession = useCallback(
    (
      input: Omit<TrainingSession, 'id' | 'startedAt' | 'successRate'>,
      overrideMastery?: MasteryStatus,
    ): TrainingSession => {
      const nowIso = new Date().toISOString();
      const successRate = computeSuccessRate(
        input.repsSuccess,
        input.repsAssisted,
        input.repsMissed,
      );

      const createdSession: TrainingSession = {
        ...input,
        id: generateId('sess'),
        startedAt: nowIso,
        successRate,
      };

      setState((prev) => {
        const nextSessions = [createdSession, ...prev.sessions];

        const existingMastery = prev.mastery.find(
          (record) =>
            record.petId === input.petId && record.exerciseId === input.exerciseId,
        );
        const totalSessionsAfter = (existingMastery?.totalSessions ?? 0) + 1;
        const bestSuccessRate = Math.max(
          existingMastery?.bestSuccessRate ?? 0,
          successRate,
        );
        const totalReps =
          Math.max(0, input.repsSuccess) +
          Math.max(0, input.repsAssisted) +
          Math.max(0, input.repsMissed);
        const nextStatus =
          overrideMastery ??
          suggestMasteryStatus(
            existingMastery?.status ?? 'not_started',
            totalSessionsAfter,
            successRate,
            totalReps,
          );

        const updatedRecord: MasteryRecord = {
          petId: input.petId,
          exerciseId: input.exerciseId,
          status: nextStatus,
          totalSessions: totalSessionsAfter,
          bestSuccessRate,
          lastPracticedAt: nowIso,
        };

        const nextMastery = existingMastery
          ? prev.mastery.map((record) =>
              record.petId === input.petId && record.exerciseId === input.exerciseId
                ? updatedRecord
                : record,
            )
          : [...prev.mastery, updatedRecord];

        let nextEnrollments = prev.enrollments;
        if (input.programId && input.lessonId && input.markLessonCompleted) {
          const program = PROGRAMS_BY_ID[input.programId];
          const baseEnrollments = ensureProgramEnrollment(
            prev.enrollments,
            input.petId,
            input.programId,
            nowIso,
          );

          nextEnrollments = baseEnrollments.map((enrollment) => {
            if (
              enrollment.petId !== input.petId ||
              enrollment.programId !== input.programId
            ) {
              return enrollment;
            }
            const completedLessonIds = enrollment.completedLessonIds.includes(
              input.lessonId!,
            )
              ? enrollment.completedLessonIds
              : [...enrollment.completedLessonIds, input.lessonId!];

            let currentLessonId = enrollment.currentLessonId;
            if (program) {
              const completedSet = new Set(completedLessonIds);
              const nextLesson = getOrderedLessons(program).find(
                (lesson) => !completedSet.has(lesson.id),
              );
              currentLessonId = nextLesson?.id ?? '';
            }

            return {
              ...enrollment,
              completedLessonIds,
              currentLessonId,
            };
          });
        }

        return {
          ...prev,
          sessions: nextSessions,
          mastery: nextMastery,
          enrollments: nextEnrollments,
        };
      });

      return createdSession;
    },
    [],
  );

  const deleteSession = useCallback((sessionId: string) => {
    setState((prev) => {
      const target = prev.sessions.find((session) => session.id === sessionId);
      if (!target) {
        return prev;
      }

      const nextSessions = prev.sessions.filter((session) => session.id !== sessionId);
      const remainingForExercise = nextSessions.filter(
        (session) =>
          session.petId === target.petId && session.exerciseId === target.exerciseId,
      );

      let nextMastery: MasteryRecord[];
      if (remainingForExercise.length === 0) {
        nextMastery = prev.mastery.filter(
          (record) =>
            !(
              record.petId === target.petId &&
              record.exerciseId === target.exerciseId
            ),
        );
      } else {
        const bestSuccessRate = Math.max(
          ...remainingForExercise.map((session) => session.successRate),
        );
        const latestSession = [...remainingForExercise].sort((a, b) =>
          b.startedAt.localeCompare(a.startedAt),
        )[0];

        nextMastery = prev.mastery.map((record) =>
          record.petId === target.petId && record.exerciseId === target.exerciseId
            ? {
                ...record,
                totalSessions: remainingForExercise.length,
                bestSuccessRate,
                lastPracticedAt: latestSession?.startedAt,
              }
            : record,
        );
      }

      return {
        ...prev,
        sessions: nextSessions,
        mastery: nextMastery,
      };
    });
  }, []);

  const setMasteryStatus = useCallback(
    (petId: string, exerciseId: string, status: MasteryStatus) => {
      setState((prev) => {
        const existing = prev.mastery.find(
          (record) => record.petId === petId && record.exerciseId === exerciseId,
        );
        if (existing) {
          return {
            ...prev,
            mastery: prev.mastery.map((record) =>
              record.petId === petId && record.exerciseId === exerciseId
                ? { ...record, status }
                : record,
            ),
          };
        }
        const newRecord: MasteryRecord = {
          petId,
          exerciseId,
          status,
          totalSessions: 0,
          bestSuccessRate: 0,
        };
        return {
          ...prev,
          mastery: [...prev.mastery, newRecord],
        };
      });
    },
    [],
  );

  const toggleSound = useCallback(() => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(
      {
        ...state,
        schemaVersion: CURRENT_SCHEMA_VERSION,
      },
      null,
      2,
    );
  }, [state]);

  const importBackupJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      const parsed = parseBackupJson(jsonText);
      if (!parsed.ok) {
        return { ok: false, error: parsed.error };
      }
      setState(parsed.state);
      return { ok: true };
    },
    [],
  );

  const resetToDemo = useCallback(() => {
    const seed = createSeedState();
    setState(seed);
    showToast('Восстановлены демонстрационные данные «Лапки».', 'info');
  }, [showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      selectedPet,
      toast,
      showToast,
      selectPet,
      addPet,
      updatePet,
      deletePet,
      enrollInProgram,
      logSession,
      deleteSession,
      setMasteryStatus,
      toggleSound,
      exportBackupJson,
      importBackupJson,
      resetToDemo,
    }),
    [
      state,
      selectedPet,
      toast,
      showToast,
      selectPet,
      addPet,
      updatePet,
      deletePet,
      enrollInProgram,
      logSession,
      deleteSession,
      setMasteryStatus,
      toggleSound,
      exportBackupJson,
      importBackupJson,
      resetToDemo,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp должен использоваться внутри <AppProvider>.');
  }
  return ctx;
}
