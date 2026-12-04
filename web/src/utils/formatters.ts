import type {
  ExerciseCategory,
  MasteryStatus,
  MotivationTag,
  PetSpecies,
  SkillLevel,
} from '../types/domain';

export const SPECIES_LABELS: Record<PetSpecies, string> = {
  dog: 'Собака',
  cat: 'Кошка',
  other: 'Другой питомец',
};

export const LEVEL_LABELS: Record<SkillLevel, string> = {
  beginner: 'Новичок',
  intermediate: 'Уверенный',
  advanced: 'Продвинутый',
};

export const CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  obedience: 'Базовое послушание',
  city: 'Город и прогулка',
  tricks: 'Трюки и игры',
  control: 'Выдержка и контроль',
  care: 'Уход и комфорт',
};

export const MASTERY_LABELS: Record<MasteryStatus, string> = {
  not_started: 'Не начато',
  learning: 'Изучаем',
  practicing: 'Закрепляем',
  mastered: 'Освоено',
};

export const MOTIVATION_LABELS: Record<MotivationTag, string> = {
  treats: 'Лакомства',
  toys: 'Игрушки',
  praise: 'Похвала',
  play: 'Совместная игра',
  sniffing: 'Поиск и нюх',
};

export const DEFAULT_AVATARS: Record<PetSpecies, string> = {
  dog: './images/avatar-dog.png',
  cat: './images/avatar-cat.png',
  other: './images/avatar-other.png',
};

/**
 * Выбирает корректную форму русского слова для числа n.
 */
export function pluralizeRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  const mod10 = abs % 10;

  if (mod100 >= 11 && mod100 <= 14) {
    return many;
  }
  if (mod10 === 1) {
    return one;
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return few;
  }
  return many;
}

/**
 * Форматирует возраст питомца по дате рождения YYYY-MM-DD.
 */
export function formatAgeRu(birthDate?: string): string {
  if (!birthDate) {
    return 'Возраст не указан';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate.trim());
  if (!match) {
    return 'Возраст не указан';
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const birth = new Date(year, month, day);
  if (
    Number.isNaN(birth.getTime()) ||
    birth.getFullYear() !== year ||
    birth.getMonth() !== month ||
    birth.getDate() !== day
  ) {
    return 'Возраст не указан';
  }

  const now = new Date();
  let totalMonths =
    (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (now.getDate() < birth.getDate()) {
    totalMonths -= 1;
  }

  if (totalMonths < 0) {
    return 'Возраст не указан';
  }
  if (totalMonths === 0) {
    return 'Менее месяца';
  }

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  if (years === 0) {
    return `${months} ${pluralizeRu(months, 'месяц', 'месяца', 'месяцев')}`;
  }
  if (months === 0) {
    return `${years} ${pluralizeRu(years, 'год', 'года', 'лет')}`;
  }
  return `${years} ${pluralizeRu(years, 'год', 'года', 'лет')} ${months} ${pluralizeRu(
    months,
    'месяц',
    'месяца',
    'месяцев',
  )}`;
}

/**
 * Человекочитаемая длительность в секундах (например «4 мин 15 сек»).
 */
export function formatDurationRu(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds)) : 0;
  if (safe === 0) {
    return '0 мин';
  }
  if (safe < 60) {
    return `${safe} сек`;
  }
  const totalMinutes = Math.floor(safe / 60);
  const remSeconds = safe % 60;
  if (totalMinutes < 60) {
    return remSeconds > 0 ? `${totalMinutes} мин ${remSeconds} сек` : `${totalMinutes} мин`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;
  return remMinutes > 0 ? `${hours} ч ${remMinutes} мин` : `${hours} ч`;
}

/**
 * Таймер формата MM:SS (например «03:45»).
 */
export function formatTimer(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Форматирует ISO-дату в короткий русский вид (например «4 дек. 2026»).
 */
export function formatDateRu(iso: string): string {
  if (!iso) {
    return '';
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
    .format(parsed)
    .replace(/\s*г\.$/u, '');
}
