import type {
  AppState,
  MasteryRecord,
  MasteryStatus,
  MotivationTag,
  Pet,
  PetSpecies,
  ProgramEnrollment,
  SkillLevel,
  TrainingSession,
} from '../types/domain';

export const STORAGE_KEY = 'lapka_app_state_v1';
export const CURRENT_SCHEMA_VERSION = 1;

const VALID_SPECIES = new Set<PetSpecies>(['dog', 'cat', 'other']);
const VALID_LEVELS = new Set<SkillLevel>(['beginner', 'intermediate', 'advanced']);
const VALID_MASTERY = new Set<MasteryStatus>([
  'not_started',
  'learning',
  'practicing',
  'mastered',
]);
const VALID_MOTIVATIONS = new Set<MotivationTag>([
  'treats',
  'toys',
  'praise',
  'play',
  'sniffing',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function validatePet(item: unknown, index: number): Pet | string {
  if (!isRecord(item)) {
    return `Питомец #${index + 1} имеет неверный формат.`;
  }
  if (!isNonEmptyString(item.id) || !isNonEmptyString(item.name)) {
    return `У питомца #${index + 1} отсутствуют id или имя.`;
  }
  if (typeof item.species !== 'string' || !VALID_SPECIES.has(item.species as PetSpecies)) {
    return `У питомца «${item.name}» указан некорректный вид.`;
  }
  if (typeof item.breed !== 'string') {
    return `У питомца «${item.name}» не указана порода.`;
  }
  if (typeof item.avatarUrl !== 'string') {
    return `У питомца «${item.name}» отсутствует avatarUrl.`;
  }
  if (
    typeof item.skillLevel !== 'string' ||
    !VALID_LEVELS.has(item.skillLevel as SkillLevel)
  ) {
    return `У питомца «${item.name}» указан некорректный уровень подготовки.`;
  }
  if (!Array.isArray(item.motivations)) {
    return `У питомца «${item.name}» поле motivations должно быть массивом.`;
  }
  const motivations = item.motivations.filter(
    (tag): tag is MotivationTag =>
      typeof tag === 'string' && VALID_MOTIVATIONS.has(tag as MotivationTag),
  );
  if (!isNonEmptyString(item.createdAt)) {
    return `У питомца «${item.name}» отсутствует дата создания createdAt.`;
  }

  return {
    id: item.id,
    name: item.name,
    species: item.species as PetSpecies,
    breed: item.breed,
    birthDate: typeof item.birthDate === 'string' ? item.birthDate : undefined,
    weightKg:
      typeof item.weightKg === 'number' && Number.isFinite(item.weightKg)
        ? item.weightKg
        : undefined,
    gender: item.gender === 'male' || item.gender === 'female' ? item.gender : undefined,
    avatarUrl: item.avatarUrl,
    skillLevel: item.skillLevel as SkillLevel,
    motivations,
    favoriteTreat: typeof item.favoriteTreat === 'string' ? item.favoriteTreat : undefined,
    notes: typeof item.notes === 'string' ? item.notes : undefined,
    activeProgramId:
      typeof item.activeProgramId === 'string' ? item.activeProgramId : undefined,
    isDemo: typeof item.isDemo === 'boolean' ? item.isDemo : undefined,
    createdAt: item.createdAt,
  };
}

function validateEnrollment(item: unknown, index: number): ProgramEnrollment | string {
  if (!isRecord(item)) {
    return `Запись программы #${index + 1} имеет неверный формат.`;
  }
  if (
    !isNonEmptyString(item.petId) ||
    !isNonEmptyString(item.programId) ||
    !isNonEmptyString(item.startedAt) ||
    !Array.isArray(item.completedLessonIds) ||
    typeof item.currentLessonId !== 'string'
  ) {
    return `Запись программы #${index + 1} содержит неполные данные.`;
  }
  const completedLessonIds = item.completedLessonIds.filter(
    (id): id is string => typeof id === 'string',
  );
  return {
    petId: item.petId,
    programId: item.programId,
    startedAt: item.startedAt,
    completedLessonIds,
    currentLessonId: item.currentLessonId,
  };
}

function validateSession(item: unknown, index: number): TrainingSession | string {
  if (!isRecord(item)) {
    return `Тренировка #${index + 1} имеет неверный формат.`;
  }
  if (
    !isNonEmptyString(item.id) ||
    !isNonEmptyString(item.petId) ||
    !isNonEmptyString(item.exerciseId) ||
    !isNonEmptyString(item.startedAt)
  ) {
    return `У тренировки #${index + 1} отсутствуют обязательные идентификаторы или дата.`;
  }
  if (
    !isFiniteNonNegative(item.durationSec) ||
    !isFiniteNonNegative(item.repsSuccess) ||
    !isFiniteNonNegative(item.repsAssisted) ||
    !isFiniteNonNegative(item.repsMissed) ||
    typeof item.successRate !== 'number' ||
    !Number.isFinite(item.successRate) ||
    item.successRate < 0 ||
    item.successRate > 100
  ) {
    return `У тренировки #${index + 1} некорректные числовые показатели.`;
  }
  const focus = item.focusRating;
  if (focus !== 1 && focus !== 2 && focus !== 3 && focus !== 4 && focus !== 5) {
    return `У тренировки #${index + 1} некорректная оценка фокуса (ожидается 1..5).`;
  }

  return {
    id: item.id,
    petId: item.petId,
    exerciseId: item.exerciseId,
    programId: typeof item.programId === 'string' ? item.programId : undefined,
    lessonId: typeof item.lessonId === 'string' ? item.lessonId : undefined,
    startedAt: item.startedAt,
    durationSec: Math.round(item.durationSec),
    repsSuccess: Math.round(item.repsSuccess),
    repsAssisted: Math.round(item.repsAssisted),
    repsMissed: Math.round(item.repsMissed),
    successRate: Math.round(item.successRate),
    focusRating: focus,
    notes: typeof item.notes === 'string' ? item.notes : undefined,
    markLessonCompleted:
      typeof item.markLessonCompleted === 'boolean' ? item.markLessonCompleted : undefined,
  };
}

function validateMastery(item: unknown, index: number): MasteryRecord | string {
  if (!isRecord(item)) {
    return `Запись навыка #${index + 1} имеет неверный формат.`;
  }
  if (
    !isNonEmptyString(item.petId) ||
    !isNonEmptyString(item.exerciseId) ||
    typeof item.status !== 'string' ||
    !VALID_MASTERY.has(item.status as MasteryStatus) ||
    !isFiniteNonNegative(item.totalSessions) ||
    typeof item.bestSuccessRate !== 'number' ||
    !Number.isFinite(item.bestSuccessRate) ||
    item.bestSuccessRate < 0 ||
    item.bestSuccessRate > 100
  ) {
    return `Запись навыка #${index + 1} содержит некорректные данные.`;
  }

  return {
    petId: item.petId,
    exerciseId: item.exerciseId,
    status: item.status as MasteryStatus,
    totalSessions: Math.round(item.totalSessions),
    bestSuccessRate: Math.round(item.bestSuccessRate),
    lastPracticedAt:
      typeof item.lastPracticedAt === 'string' ? item.lastPracticedAt : undefined,
  };
}

/**
 * Валидирует и нормализует JSON резервной копии состояния приложения.
 */
export function parseBackupJson(
  jsonText: string,
): { ok: true; state: AppState } | { ok: false; error: string } {
  if (typeof jsonText !== 'string' || jsonText.trim().length === 0) {
    return { ok: false, error: 'Файл резервной копии пуст.' };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Не удалось прочитать JSON: проверьте корректность файла.' };
  }

  if (!isRecord(raw)) {
    return { ok: false, error: 'Корневой элемент резервной копии должен быть объектом.' };
  }

  if (raw.schemaVersion !== CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Неподдерживаемая версия схемы (${String(raw.schemaVersion)}). Ожидается версия ${CURRENT_SCHEMA_VERSION}.`,
    };
  }

  if (
    !Array.isArray(raw.pets) ||
    !Array.isArray(raw.enrollments) ||
    !Array.isArray(raw.sessions) ||
    !Array.isArray(raw.mastery)
  ) {
    return {
      ok: false,
      error: 'В файле отсутствуют обязательные разделы (pets, enrollments, sessions, mastery).',
    };
  }

  if (raw.selectedPetId !== null && typeof raw.selectedPetId !== 'string') {
    return { ok: false, error: 'Поле selectedPetId должно быть строкой или null.' };
  }

  if (raw.soundEnabled !== undefined && typeof raw.soundEnabled !== 'boolean') {
    return { ok: false, error: 'Поле soundEnabled должно иметь логическое значение.' };
  }

  const pets: Pet[] = [];
  for (let i = 0; i < raw.pets.length; i += 1) {
    const validated = validatePet(raw.pets[i], i);
    if (typeof validated === 'string') {
      return { ok: false, error: validated };
    }
    pets.push(validated);
  }

  const enrollments: ProgramEnrollment[] = [];
  for (let i = 0; i < raw.enrollments.length; i += 1) {
    const validated = validateEnrollment(raw.enrollments[i], i);
    if (typeof validated === 'string') {
      return { ok: false, error: validated };
    }
    enrollments.push(validated);
  }

  const sessions: TrainingSession[] = [];
  for (let i = 0; i < raw.sessions.length; i += 1) {
    const validated = validateSession(raw.sessions[i], i);
    if (typeof validated === 'string') {
      return { ok: false, error: validated };
    }
    sessions.push(validated);
  }

  const mastery: MasteryRecord[] = [];
  for (let i = 0; i < raw.mastery.length; i += 1) {
    const validated = validateMastery(raw.mastery[i], i);
    if (typeof validated === 'string') {
      return { ok: false, error: validated };
    }
    mastery.push(validated);
  }

  const petIds = new Set(pets.map((p) => p.id));
  const selectedPetId =
    raw.selectedPetId !== null && petIds.has(raw.selectedPetId)
      ? raw.selectedPetId
      : pets[0]?.id ?? null;

  return {
    ok: true,
    state: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      pets,
      selectedPetId,
      enrollments,
      sessions,
      mastery,
      soundEnabled: raw.soundEnabled ?? true,
    },
  };
}

function getSafeLocalStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage
      ? window.localStorage
      : null;
  } catch {
    return null;
  }
}

export function loadStoredState(): AppState | null {
  const storage = getSafeLocalStorage();
  if (!storage) {
    return null;
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = parseBackupJson(raw);
    return parsed.ok ? parsed.state : null;
  } catch {
    return null;
  }
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const maybeDom = err as { name?: string; code?: number };
  return (
    maybeDom.name === 'QuotaExceededError' ||
    maybeDom.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    maybeDom.code === 22 ||
    maybeDom.code === 1014
  );
}

export function saveStoredState(
  state: AppState,
): { ok: true } | { ok: false; quotaExceeded: boolean; error: string } {
  const storage = getSafeLocalStorage();
  if (!storage) {
    return { ok: false, quotaExceeded: false, error: 'localStorage недоступен' };
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    const quotaExceeded = isQuotaExceededError(err);
    return {
      ok: false,
      quotaExceeded,
      error: quotaExceeded
        ? 'Недостаточно места в локальном хранилище браузера.'
        : 'Не удалось сохранить данные в браузер.',
    };
  }
}

export function clearStoredState(): void {
  const storage = getSafeLocalStorage();
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Сжимает загруженное изображение через canvas до квадрата/предела maxSize×maxSize
 * в JPEG (качество 0.78) для компактного хранения в localStorage.
 */
export function compressImageFile(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || (file.type && !file.type.startsWith('image/'))) {
      reject(new Error('Выберите файл изображения (JPEG, PNG или WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      reject(new Error('Не удалось прочитать файл изображения.'));
    };
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Ошибка декодирования изображения.'));
        return;
      }

      const img = new Image();
      img.onerror = () => {
        reject(new Error('Файл повреждён или формат изображения не поддерживается.'));
      };
      img.onload = () => {
        try {
          const width = img.naturalWidth || img.width;
          const height = img.naturalHeight || img.height;
          if (!width || !height) {
            reject(new Error('Не удалось определить размеры изображения.'));
            return;
          }

          const scale = Math.min(1, maxSize / Math.max(width, height));
          const targetW = Math.max(1, Math.round(width * scale));
          const targetH = Math.max(1, Math.round(height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Браузер не поддерживает 2D-контекст для сжатия фото.'));
            return;
          }

          // Warm paper background in case source PNG/WebP has transparency
          ctx.fillStyle = '#FAF7F2';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);

          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          resolve(compressed);
        } catch {
          reject(new Error('Не удалось сжать изображение.'));
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
