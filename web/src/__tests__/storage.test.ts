import { describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION, parseBackupJson } from '../store/storage';
import type { AppState } from '../types/domain';

function makeValidState(): AppState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    pets: [
      {
        id: 'pet-reks-demo',
        name: 'Рекс',
        species: 'dog',
        breed: 'Вельш-корги пемброк',
        birthDate: '2026-03-01',
        weightKg: 11.4,
        gender: 'male',
        avatarUrl: '/images/avatar-dog.png',
        skillLevel: 'beginner',
        motivations: ['treats', 'play'],
        favoriteTreat: 'Сублимированная индейка',
        notes: 'Отлично держит контакт.',
        activeProgramId: 'puppy-basics',
        isDemo: true,
        createdAt: '2026-12-01T10:00:00.000Z',
      },
    ],
    selectedPetId: 'pet-reks-demo',
    enrollments: [
      {
        petId: 'pet-reks-demo',
        programId: 'puppy-basics',
        startedAt: '2026-12-01T10:00:00.000Z',
        completedLessonIds: ['puppy-1'],
        currentLessonId: 'puppy-2',
      },
    ],
    sessions: [
      {
        id: 'sess-1',
        petId: 'pet-reks-demo',
        exerciseId: 'eye-contact',
        programId: 'puppy-basics',
        lessonId: 'puppy-1',
        startedAt: '2026-12-03T12:00:00.000Z',
        durationSec: 240,
        repsSuccess: 9,
        repsAssisted: 1,
        repsMissed: 0,
        successRate: 90,
        focusRating: 5,
        notes: 'Супер концентрация',
        markLessonCompleted: true,
      },
    ],
    mastery: [
      {
        petId: 'pet-reks-demo',
        exerciseId: 'eye-contact',
        status: 'practicing',
        totalSessions: 1,
        bestSuccessRate: 90,
        lastPracticedAt: '2026-12-03T12:00:00.000Z',
      },
    ],
    soundEnabled: true,
  };
}

describe('parseBackupJson', () => {
  it('parses a valid backup JSON and preserves all fields', () => {
    const valid = makeValidState();
    const res = parseBackupJson(JSON.stringify(valid));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state).toEqual(valid);
    }
  });

  it('normalizes dangling selectedPetId to first available pet', () => {
    const state = makeValidState();
    state.selectedPetId = 'missing-pet-id';
    const res = parseBackupJson(JSON.stringify(state));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.selectedPetId).toBe('pet-reks-demo');
    }
  });

  it('rejects empty string and invalid JSON syntax', () => {
    expect(parseBackupJson('').ok).toBe(false);
    expect(parseBackupJson('{bad json').ok).toBe(false);
  });

  it('rejects unsupported schemaVersion', () => {
    const bad = { ...makeValidState(), schemaVersion: 99 };
    const res = parseBackupJson(JSON.stringify(bad));
    expect(res.ok).toBe(false);
  });

  it('rejects invalid pet species or out-of-range session focusRating', () => {
    const badSpecies = makeValidState();
    (badSpecies.pets[0] as unknown as { species: string }).species = 'dragon';
    expect(parseBackupJson(JSON.stringify(badSpecies)).ok).toBe(false);

    const badFocus = makeValidState();
    (badFocus.sessions[0] as unknown as { focusRating: number }).focusRating = 6;
    expect(parseBackupJson(JSON.stringify(badFocus)).ok).toBe(false);
  });

  it('rejects missing core arrays', () => {
    const incomplete = { schemaVersion: 1, pets: [] };
    expect(parseBackupJson(JSON.stringify(incomplete)).ok).toBe(false);
  });
});
