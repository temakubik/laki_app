import { describe, expect, it } from 'vitest';
import {
  computePetStreak,
  computeSuccessRate,
  getDailyActivity,
  getPetMasteryForExercise,
  getPetMasterySummary,
  getProgramProgress,
  suggestMasteryStatus,
} from '../store/stats';
import type {
  MasteryRecord,
  ProgramEnrollment,
  TrainingProgram,
  TrainingSession,
} from '../types/domain';

function makeSession(overrides: Partial<TrainingSession>): TrainingSession {
  return {
    id: 's1',
    petId: 'pet-1',
    exerciseId: 'sit-basic',
    startedAt: '2026-12-04T10:00:00',
    durationSec: 180,
    repsSuccess: 8,
    repsAssisted: 2,
    repsMissed: 0,
    successRate: 80,
    focusRating: 4,
    ...overrides,
  };
}

describe('computeSuccessRate', () => {
  // Формула: Math.round((success / (success + assisted + missed)) * 100), где 0 повторений -> 0
  it('returns 0 when total reps is 0', () => {
    expect(computeSuccessRate(0, 0, 0)).toBe(0);
  });

  it('computes clean percentage without counting assisted as full success', () => {
    expect(computeSuccessRate(8, 2, 0)).toBe(80);
    expect(computeSuccessRate(5, 3, 2)).toBe(50);
    expect(computeSuccessRate(2, 1, 0)).toBe(67);
  });

  it('handles negative values safely by clamping to zero', () => {
    expect(computeSuccessRate(-3, 4, 1)).toBe(0);
    expect(computeSuccessRate(5, -2, 5)).toBe(50);
  });
});

describe('suggestMasteryStatus', () => {
  it('never automatically downgrades mastered or practicing status', () => {
    expect(suggestMasteryStatus('mastered', 1, 10, 2)).toBe('mastered');
    expect(suggestMasteryStatus('practicing', 2, 25, 4)).toBe('practicing');
  });

  it('progresses from not_started -> learning -> practicing -> mastered based on sessions and rate', () => {
    expect(suggestMasteryStatus('not_started', 1, 40, 5)).toBe('learning');
    expect(suggestMasteryStatus('learning', 2, 65, 5)).toBe('practicing');
    expect(suggestMasteryStatus('practicing', 5, 90, 8)).toBe('mastered');
  });

  it('requires minimum reps and success rate before promoting to mastered', () => {
    expect(suggestMasteryStatus('practicing', 5, 84, 10)).toBe('practicing');
    expect(suggestMasteryStatus('practicing', 5, 95, 3)).toBe('practicing');
    expect(suggestMasteryStatus('learning', 1, 100, 10)).toBe('learning');
  });
});

describe('computePetStreak', () => {
  it('returns zeroes when pet has no sessions', () => {
    const res = computePetStreak([], 'pet-1', new Date(2026, 11, 4, 12, 0));
    expect(res).toEqual({ currentStreak: 0, bestStreak: 0, trainedToday: false });
  });

  it('counts current and best streak including today', () => {
    const now = new Date(2026, 11, 4, 15, 0);
    const sessions: TrainingSession[] = [
      makeSession({ id: 'a', startedAt: new Date(2026, 10, 25, 10, 0).toISOString() }),
      makeSession({ id: 'b', startedAt: new Date(2026, 10, 26, 10, 0).toISOString() }),
      makeSession({ id: 'c', startedAt: new Date(2026, 10, 27, 10, 0).toISOString() }),
      makeSession({ id: 'd', startedAt: new Date(2026, 10, 28, 10, 0).toISOString() }),
      makeSession({ id: 'e', startedAt: new Date(2026, 11, 3, 9, 0).toISOString() }),
      makeSession({ id: 'f', startedAt: new Date(2026, 11, 4, 11, 0).toISOString() }),
      makeSession({ id: 'other', petId: 'pet-2', startedAt: new Date(2026, 11, 2, 11, 0).toISOString() }),
    ];

    expect(computePetStreak(sessions, 'pet-1', now)).toEqual({
      currentStreak: 2,
      bestStreak: 4,
      trainedToday: true,
    });
  });

  it('keeps currentStreak alive if last session was yesterday', () => {
    const now = new Date(2026, 11, 4, 10, 0);
    const sessions: TrainingSession[] = [
      makeSession({ id: '1', startedAt: new Date(2026, 11, 2, 18, 0).toISOString() }),
      makeSession({ id: '2', startedAt: new Date(2026, 11, 3, 18, 0).toISOString() }),
    ];

    expect(computePetStreak(sessions, 'pet-1', now)).toEqual({
      currentStreak: 2,
      bestStreak: 2,
      trainedToday: false,
    });
  });

  it('resets currentStreak to 0 if gap is two or more days', () => {
    const now = new Date(2026, 11, 4, 10, 0);
    const sessions: TrainingSession[] = [
      makeSession({ id: '1', startedAt: new Date(2026, 11, 1, 18, 0).toISOString() }),
      makeSession({ id: '2', startedAt: new Date(2026, 11, 2, 18, 0).toISOString() }),
    ];

    expect(computePetStreak(sessions, 'pet-1', now)).toEqual({
      currentStreak: 0,
      bestStreak: 2,
      trainedToday: false,
    });
  });
});

describe('getDailyActivity', () => {
  it('aggregates sessionsCount and minutes per calendar day over requested window', () => {
    const now = new Date(2026, 11, 4, 14, 0);
    const sessions: TrainingSession[] = [
      makeSession({
        id: '1',
        durationSec: 180,
        startedAt: new Date(2026, 11, 4, 9, 0).toISOString(),
      }),
      makeSession({
        id: '2',
        durationSec: 120,
        startedAt: new Date(2026, 11, 4, 12, 0).toISOString(),
      }),
      makeSession({
        id: '3',
        durationSec: 240,
        startedAt: new Date(2026, 11, 2, 18, 0).toISOString(),
      }),
    ];

    const activity = getDailyActivity(sessions, 'pet-1', 3, now);
    expect(activity).toHaveLength(3);
    expect(activity[0]).toMatchObject({ dateKey: '2026-12-02', sessionsCount: 1, minutes: 4 });
    expect(activity[1]).toMatchObject({ dateKey: '2026-12-03', sessionsCount: 0, minutes: 0 });
    expect(activity[2]).toMatchObject({ dateKey: '2026-12-04', sessionsCount: 2, minutes: 5 });
  });
});

describe('getProgramProgress & mastery helpers', () => {
  const program: TrainingProgram = {
    id: 'prog-1',
    title: 'База',
    subtitle: 'Первые шаги',
    description: 'Описание',
    species: ['dog'],
    level: 'beginner',
    durationWeeks: 2,
    sessionsPerWeek: 3,
    accentColor: 'pine',
    goals: ['Цель'],
    lessons: [
      { id: 'l2', week: 1, order: 2, exerciseId: 'sit-basic', goal: 'Сидеть', targetReps: 10, targetSuccessRate: 80 },
      { id: 'l1', week: 1, order: 1, exerciseId: 'eye-contact', goal: 'Глазки', targetReps: 10, targetSuccessRate: 80 },
      { id: 'l3', week: 2, order: 1, exerciseId: 'down-basic', goal: 'Лежать', targetReps: 8, targetSuccessRate: 75 },
    ],
  };

  it('computes progress and picks next uncompleted lesson in week/order sequence', () => {
    expect(getProgramProgress(undefined, program)).toEqual({
      completedCount: 0,
      totalCount: 3,
      percent: 0,
      nextLesson: program.lessons[1],
      isCompleted: false,
    });

    const enrollment: ProgramEnrollment = {
      petId: 'pet-1',
      programId: 'prog-1',
      startedAt: '2026-12-01T10:00:00Z',
      completedLessonIds: ['l1', 'non-existent-id'],
      currentLessonId: 'l2',
    };

    const progress = getProgramProgress(enrollment, program);
    expect(progress.completedCount).toBe(1);
    expect(progress.totalCount).toBe(3);
    expect(progress.percent).toBe(33);
    expect(progress.nextLesson?.id).toBe('l2');
    expect(progress.isCompleted).toBe(false);

    const finished = getProgramProgress(
      { ...enrollment, completedLessonIds: ['l1', 'l2', 'l3'] },
      program,
    );
    expect(finished.percent).toBe(100);
    expect(finished.nextLesson).toBeNull();
    expect(finished.isCompleted).toBe(true);
  });

  it('summarizes pet mastery records accurately', () => {
    const records: MasteryRecord[] = [
      { petId: 'pet-1', exerciseId: 'a', status: 'mastered', totalSessions: 6, bestSuccessRate: 95 },
      { petId: 'pet-1', exerciseId: 'b', status: 'practicing', totalSessions: 3, bestSuccessRate: 75 },
      { petId: 'pet-1', exerciseId: 'c', status: 'learning', totalSessions: 1, bestSuccessRate: 50 },
      { petId: 'pet-1', exerciseId: 'd', status: 'not_started', totalSessions: 0, bestSuccessRate: 0 },
      { petId: 'pet-2', exerciseId: 'a', status: 'mastered', totalSessions: 5, bestSuccessRate: 90 },
    ];

    expect(getPetMasterySummary(records, 'pet-1')).toEqual({
      mastered: 1,
      practicing: 1,
      learning: 1,
      total: 3,
    });
    expect(getPetMasteryForExercise(records, 'pet-1', 'b')?.bestSuccessRate).toBe(75);
    expect(getPetMasteryForExercise(records, 'pet-1', 'missing')).toBeUndefined();
  });
});
