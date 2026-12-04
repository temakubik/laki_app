import type {
  MasteryRecord,
  MasteryStatus,
  ProgramEnrollment,
  ProgramLesson,
  TrainingProgram,
  TrainingSession,
} from '../types/domain';

const MS_PER_DAY = 86_400_000;
const RU_WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] as const;

function sanitizeCount(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, value);
}

function toLocalDayIndex(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY,
  );
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Рассчитывает процент чистых успешных повторений без подсказки (0..100).
 * Формула: Math.round((success / (success + assisted + missed)) * 100).
 */
export function computeSuccessRate(
  success: number,
  assisted: number,
  missed: number,
): number {
  const s = sanitizeCount(success);
  const a = sanitizeCount(assisted);
  const m = sanitizeCount(missed);
  const total = s + a + m;
  if (total <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round((s / total) * 100)));
}

/**
 * Предлагает следующий статус освоения навыка без автоматического понижения.
 */
export function suggestMasteryStatus(
  current: MasteryStatus,
  totalSessionsAfter: number,
  successRate: number,
  totalReps: number,
): MasteryStatus {
  if (current === 'mastered') {
    return 'mastered';
  }
  if (totalSessionsAfter >= 5 && successRate >= 85 && totalReps >= 5) {
    return 'mastered';
  }
  if (current === 'practicing') {
    return 'practicing';
  }
  if (totalSessionsAfter >= 2 && successRate >= 60 && totalReps >= 3) {
    return 'practicing';
  }
  if (totalSessionsAfter >= 1) {
    return 'learning';
  }
  return current;
}

/**
 * Вычисляет текущую и лучшую серию тренировочных дней (стрик) питомца.
 */
export function computePetStreak(
  sessions: TrainingSession[],
  petId: string,
  now: Date = new Date(),
): { currentStreak: number; bestStreak: number; trainedToday: boolean } {
  const dayIndices = new Set<number>();
  for (const session of sessions) {
    if (session.petId !== petId) {
      continue;
    }
    const parsed = new Date(session.startedAt);
    if (Number.isNaN(parsed.getTime())) {
      continue;
    }
    dayIndices.add(toLocalDayIndex(parsed));
  }

  if (dayIndices.size === 0) {
    return { currentStreak: 0, bestStreak: 0, trainedToday: false };
  }

  const sorted = Array.from(dayIndices).sort((a, b) => a - b);
  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i] === sorted[i - 1] + 1) {
      running += 1;
      if (running > bestStreak) {
        bestStreak = running;
      }
    } else {
      running = 1;
    }
  }

  const todayIdx = toLocalDayIndex(now);
  const trainedToday = dayIndices.has(todayIdx);

  let cursor: number | null = null;
  if (trainedToday) {
    cursor = todayIdx;
  } else if (dayIndices.has(todayIdx - 1)) {
    cursor = todayIdx - 1;
  }

  let currentStreak = 0;
  while (cursor !== null && dayIndices.has(cursor)) {
    currentStreak += 1;
    cursor -= 1;
  }

  return { currentStreak, bestStreak, trainedToday };
}

/**
 * Возвращает дневную активность питомца за последние N дней (по умолчанию 14).
 */
export function getDailyActivity(
  sessions: TrainingSession[],
  petId: string,
  days = 14,
  now: Date = new Date(),
): { dateKey: string; label: string; sessionsCount: number; minutes: number }[] {
  const totalDays = Math.max(1, Math.trunc(days));
  const totalsByDay = new Map<string, { sessionsCount: number; durationSec: number }>();

  for (const session of sessions) {
    if (session.petId !== petId) {
      continue;
    }
    const parsed = new Date(session.startedAt);
    if (Number.isNaN(parsed.getTime())) {
      continue;
    }
    const key = toLocalDateKey(parsed);
    const prev = totalsByDay.get(key) ?? { sessionsCount: 0, durationSec: 0 };
    prev.sessionsCount += 1;
    prev.durationSec += sanitizeCount(session.durationSec);
    totalsByDay.set(key, prev);
  }

  const result: {
    dateKey: string;
    label: string;
    sessionsCount: number;
    minutes: number;
  }[] = [];

  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const dateKey = toLocalDateKey(day);
    const agg = totalsByDay.get(dateKey);
    const label =
      totalDays <= 7
        ? RU_WEEKDAYS_SHORT[day.getDay()]
        : `${String(day.getDate()).padStart(2, '0')}.${String(day.getMonth() + 1).padStart(
            2,
            '0',
          )}`;

    result.push({
      dateKey,
      label,
      sessionsCount: agg?.sessionsCount ?? 0,
      minutes: agg ? Math.round(agg.durationSec / 60) : 0,
    });
  }

  return result;
}

/**
 * Рассчитывает прогресс прохождения программы обучения и следующий урок.
 */
export function getProgramProgress(
  enrollment: ProgramEnrollment | undefined,
  program: TrainingProgram,
): {
  completedCount: number;
  totalCount: number;
  percent: number;
  nextLesson: ProgramLesson | null;
  isCompleted: boolean;
} {
  const orderedLessons = [...program.lessons].sort(
    (a, b) => a.week - b.week || a.order - b.order,
  );
  const validIds = new Set(orderedLessons.map((lesson) => lesson.id));
  const completedSet = new Set(
    (enrollment?.completedLessonIds ?? []).filter((id) => validIds.has(id)),
  );

  const totalCount = orderedLessons.length;
  const completedCount = completedSet.size;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const nextLesson = orderedLessons.find((lesson) => !completedSet.has(lesson.id)) ?? null;
  const isCompleted = totalCount > 0 && completedCount === totalCount;

  return {
    completedCount,
    totalCount,
    percent,
    nextLesson,
    isCompleted,
  };
}

/**
 * Сводка освоенных навыков питомца.
 */
export function getPetMasterySummary(
  mastery: MasteryRecord[],
  petId: string,
): { mastered: number; practicing: number; learning: number; total: number } {
  let mastered = 0;
  let practicing = 0;
  let learning = 0;

  for (const record of mastery) {
    if (record.petId !== petId) {
      continue;
    }
    if (record.status === 'mastered') {
      mastered += 1;
    } else if (record.status === 'practicing') {
      practicing += 1;
    } else if (record.status === 'learning') {
      learning += 1;
    }
  }

  return {
    mastered,
    practicing,
    learning,
    total: mastered + practicing + learning,
  };
}

/**
 * Возвращает запись об освоении конкретного упражнения для питомца.
 */
export function getPetMasteryForExercise(
  mastery: MasteryRecord[],
  petId: string,
  exerciseId: string,
): MasteryRecord | undefined {
  return mastery.find(
    (record) => record.petId === petId && record.exerciseId === exerciseId,
  );
}
