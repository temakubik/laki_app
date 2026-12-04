import type { AppState } from '../types/domain';

function daysAgoIso(base: Date, daysAgo: number, hours: number, minutes: number): string {
  const date = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() - daysAgo,
    hours,
    minutes,
    0,
    0,
  );
  return date.toISOString();
}

function monthsAgoDateString(base: Date, monthsAgo: number): string {
  const safeDay = Math.min(base.getDate(), 28);
  const date = new Date(base.getFullYear(), base.getMonth() - monthsAgo, safeDay);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createSeedState(): AppState {
  const now = new Date();
  const petId = 'pet-reks-demo';

  const session1At = daysAgoIso(now, 5, 10, 15);
  const session2At = daysAgoIso(now, 4, 18, 30);
  const session3At = daysAgoIso(now, 2, 11, 20);
  const session4At = daysAgoIso(now, 1, 19, 10);
  const enrolledAt = daysAgoIso(now, 6, 12, 0);

  return {
    schemaVersion: 1,
    pets: [
      {
        id: petId,
        name: 'Рекс',
        species: 'dog',
        breed: 'Вельш-корги пемброк',
        birthDate: monthsAgoDateString(now, 9),
        weightKg: 11.4,
        gender: 'male',
        avatarUrl: './images/avatar-dog.png',
        skillLevel: 'beginner',
        motivations: ['treats', 'play', 'praise'],
        favoriteTreat: 'Сублимированная индейка',
        notes:
          'Любознательный и быстро включается в работу за кусочки индейки. На улице иногда отвлекается на голубей.',
        activeProgramId: 'puppy-basics',
        isDemo: true,
        createdAt: enrolledAt,
      },
    ],
    selectedPetId: petId,
    enrollments: [
      {
        petId,
        programId: 'puppy-basics',
        startedAt: enrolledAt,
        completedLessonIds: ['puppy-1', 'puppy-2', 'puppy-3'],
        currentLessonId: 'puppy-4',
      },
    ],
    sessions: [
      {
        id: 'sess-demo-4',
        petId,
        exerciseId: 'sit-basic',
        programId: 'puppy-basics',
        lessonId: 'puppy-3',
        startedAt: session4At,
        durationSec: 300,
        repsSuccess: 8,
        repsAssisted: 2,
        repsMissed: 0,
        successRate: 80,
        focusRating: 5,
        notes:
          'На коврике садится уже без подсказки рукой! Пробовали короткую паузу в две секунды перед выдачей индейки.',
        markLessonCompleted: true,
      },
      {
        id: 'sess-demo-3',
        petId,
        exerciseId: 'sit-basic',
        programId: 'puppy-basics',
        lessonId: 'puppy-3',
        startedAt: session3At,
        durationSec: 360,
        repsSuccess: 7,
        repsAssisted: 2,
        repsMissed: 1,
        successRate: 70,
        focusRating: 4,
        notes:
          'Начал с наведения, но в середине занятия Рекс сам поймал движение и сел два раза подряд только за жест.',
        markLessonCompleted: true,
      },
      {
        id: 'sess-demo-2',
        petId,
        exerciseId: 'eye-contact',
        programId: 'puppy-basics',
        lessonId: 'puppy-2',
        startedAt: session2At,
        durationSec: 300,
        repsSuccess: 9,
        repsAssisted: 1,
        repsMissed: 0,
        successRate: 90,
        focusRating: 4,
        notes:
          'Очень быстро понял игру в «Глазки» — сам переводит взгляд с руки на лицо и ждёт щелчка.',
        markLessonCompleted: true,
      },
      {
        id: 'sess-demo-1',
        petId,
        exerciseId: 'clicker-charge',
        programId: 'puppy-basics',
        lessonId: 'puppy-1',
        startedAt: session1At,
        durationSec: 240,
        repsSuccess: 12,
        repsAssisted: 0,
        repsMissed: 0,
        successRate: 100,
        focusRating: 5,
        notes:
          'Первое знакомство с кликером: звук не испугал, после шестого клика уже весело разворачивает уши на маркер.',
        markLessonCompleted: true,
      },
    ],
    mastery: [
      {
        petId,
        exerciseId: 'clicker-charge',
        status: 'mastered',
        totalSessions: 1,
        bestSuccessRate: 100,
        lastPracticedAt: session1At,
      },
      {
        petId,
        exerciseId: 'eye-contact',
        status: 'mastered',
        totalSessions: 1,
        bestSuccessRate: 90,
        lastPracticedAt: session2At,
      },
      {
        petId,
        exerciseId: 'sit-basic',
        status: 'practicing',
        totalSessions: 2,
        bestSuccessRate: 80,
        lastPracticedAt: session4At,
      },
    ],
    soundEnabled: true,
  };
}
