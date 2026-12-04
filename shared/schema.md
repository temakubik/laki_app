# Лапка — Общая схема данных и бизнес-правила (Web + Android)

Документ фиксирует единую модель данных (`schemaVersion = 1`), формат JSON-бэкапа и детерминированные правила расчёта статистики, чтобы веб-приложение (TypeScript / `localStorage`) и будущий Android-клиент (Kotlin Serialization / Room) были полностью совместимы при переносе данных.

---

## 1. Версионирование схемы

- Текущая версия: `schemaVersion = 1`
- Ключ хранения в Web `localStorage`: `lapka_app_state_v1`
- Формат резервной копии (`.json`): сериализованный корневой объект `AppState` с полем `"schemaVersion": 1`.

---

## 2. Сущности доменной модели

### 2.1 Перечисления (Enums / String Unions)

| Тип | Допустимые значения | Назначение |
|---|---|---|
| `PetSpecies` | `'dog'`, `'cat'`, `'other'` | Вид питомца |
| `SkillLevel` | `'beginner'`, `'intermediate'`, `'advanced'` | Уровень подготовки / сложности |
| `ExerciseCategory` | `'obedience'`, `'city'`, `'tricks'`, `'control'`, `'care'` | Категория навыка |
| `MasteryStatus` | `'not_started'`, `'learning'`, `'practicing'`, `'mastered'` | Уровень освоения навыка |
| `MotivationTag` | `'treats'`, `'toys'`, `'praise'`, `'play'`, `'sniffing'` | Основные мотивации питомца |

### 2.2 Питомец (`Pet`)

| Поле | Тип | Обязательно | Описание / Room-заметки |
|---|---|---|---|
| `id` | `string` (UUID / slug) | Да | Primary key (`pets.id`) |
| `name` | `string` | Да | Кличка питомца |
| `species` | `PetSpecies` | Да | Вид |
| `breed` | `string` | Да | Порода |
| `birthDate` | `string` (`YYYY-MM-DD`) | Нет | Дата рождения для вычисления возраста |
| `weightKg` | `number` | Нет | Вес в кг |
| `gender` | `'male' \| 'female'` | Нет | Пол |
| `avatarUrl` | `string` | Да | Data URL (JPEG ≤ 256×256) или `/images/avatar-{species}.png` |
| `skillLevel` | `SkillLevel` | Да | Текущий уровень питомца |
| `motivations` | `MotivationTag[]` | Да | Хранится как JSON-массив или join-таблица в Room |
| `favoriteTreat` | `string` | Нет | Любимое лакомство |
| `notes` | `string` | Нет | Индивидуальные заметки |
| `activeProgramId` | `string` | Нет | ID текущей выбранной программы |
| `isDemo` | `boolean` | Нет | Признак демонстрационного профиля |
| `createdAt` | `string` (ISO 8601) | Да | Дата создания записи |

### 2.3 Запись на программу (`ProgramEnrollment`)

Составной ключ для Android Room: `(petId, programId)` (с `ForeignKey` на `Pet.id`, `onDelete = CASCADE`).

| Поле | Тип | Описание |
|---|---|---|
| `petId` | `string` | ID питомца |
| `programId` | `string` | ID программы из статического каталога |
| `startedAt` | `string` (ISO 8601) | Дата начала программы |
| `completedLessonIds` | `string[]` | Список завершённых `ProgramLesson.id` |
| `currentLessonId` | `string` | Следующий рекомендуемый `ProgramLesson.id` |

### 2.4 Тренировочная сессия (`TrainingSession`)

| Поле | Тип | Обязательно | Описание |
|---|---|---|---|
| `id` | `string` | Да | Primary key (`training_sessions.id`) |
| `petId` | `string` | Да | FK → `Pet.id` |
| `exerciseId` | `string` | Да | ID упражнения из каталога |
| `programId` | `string` | Нет | ID программы, если занятие в рамках курса |
| `lessonId` | `string` | Нет | ID урока программы |
| `startedAt` | `string` (ISO 8601) | Да | Время фиксации / старта сессии |
| `durationSec` | `number` (int ≥ 0) | Да | Длительность тренировки в секундах |
| `repsSuccess` | `number` (int ≥ 0) | Да | Чистые успешные повторения без подсказки |
| `repsAssisted` | `number` (int ≥ 0) | Да | Повторения с наведением / подсказкой |
| `repsMissed` | `number` (int ≥ 0) | Да | Срывы / ошибки / отсутствие реакции |
| `successRate` | `number` (0..100) | Да | Рассчитанный процент успеха |
| `focusRating` | `1 \| 2 \| 3 \| 4 \| 5` | Да | Субъективная оценка концентрации (1–5) |
| `notes` | `string` | Нет | Заметка по итогам тренировки |
| `markLessonCompleted` | `boolean` | Нет | Пометка о зачёте урока программы |

### 2.5 Освоение навыка (`MasteryRecord`)

Составной ключ для Android Room: `(petId, exerciseId)`.

| Поле | Тип | Описание |
|---|---|---|
| `petId` | `string` | ID питомца |
| `exerciseId` | `string` | ID упражнения |
| `status` | `MasteryStatus` | Текущий статус |
| `totalSessions` | `number` | Суммарное количество сессий по упражнению |
| `bestSuccessRate` | `number` (0..100) | Лучший зафиксированный процент успеха |
| `lastPracticedAt` | `string` (ISO 8601) | Дата последней практики |

### 2.6 Корневой снимок состояния (`AppState`) — JSON-бэкап v1

```json
{
  "schemaVersion": 1,
  "pets": [],
  "selectedPetId": null,
  "enrollments": [],
  "sessions": [],
  "mastery": [],
  "soundEnabled": true
}
```

#### Правила валидации импорта (`parseBackupJson`)
1. Входной JSON должен быть не-null объектом.
2. Поле `schemaVersion` должно быть целым числом `1`.
3. Поля `pets`, `enrollments`, `sessions`, `mastery` должны быть массивами.
4. Поле `selectedPetId` должно быть `string` или `null` (если указывает на несуществующий `pet.id`, сбрасывается на первого питомца или `null`).
5. Поле `soundEnabled` должно быть `boolean` (при отсутствии допускается fallback `true`).
6. Каждый элемент в `pets` обязан иметь строковые `id`, `name`, `species` (`dog | cat | other`), `breed`, `skillLevel`, `avatarUrl`, массив `motivations`, строковый `createdAt`.
7. Каждый элемент в `sessions` обязан иметь `id`, `petId`, `exerciseId`, `startedAt`, числовые `durationSec`, `repsSuccess`, `repsAssisted`, `repsMissed`, `successRate` (0..100), `focusRating` (1..5).
8. Каждый элемент в `enrollments` обязан иметь `petId`, `programId`, `startedAt`, массив `completedLessonIds`, `currentLessonId`.
9. Каждый элемент в `mastery` обязан иметь `petId`, `exerciseId`, `status`, числовые `totalSessions`, `bestSuccessRate`.

---

## 3. Единые расчётные формулы

### 3.1 Процент успеха (`computeSuccessRate`)
```
total = repsSuccess + repsAssisted + repsMissed
successRate = total > 0 ? Math.round((repsSuccess / total) * 100) : 0
```
- Учитываются только чистые выполнения (`repsSuccess`), чтобы подсказки (`repsAssisted`) не завышали показатель закреплённого навыка.
- Значение ограничивается диапазоном `0..100`.

### 3.2 Автопредложение статуса освоения (`suggestMasteryStatus`)
Понижение статуса автоматически не происходит (понизить можно только вручную).
- Если `current === 'mastered'` → `'mastered'`
- Иначе если `totalSessionsAfter >= 5 && successRate >= 85 && totalReps >= 5` → `'mastered'`
- Иначе если `current === 'practicing'` → `'practicing'`
- Иначе если `totalSessionsAfter >= 2 && successRate >= 60 && totalReps >= 3` → `'practicing'`
- Иначе если `totalSessionsAfter >= 1` → `'learning'`
- Иначе → `current`

### 3.3 Серия тренировок / Стрик (`computePetStreak`)
1. Из всех сессий выбранного `petId` извлекаются уникальные календарные дни (`YYYY-MM-DD` в локальной таймзоне устройства).
2. Даты переводятся в порядковые номера дней (`dayIndex = floor(Date.UTC(y, m, d) / 86_400_000)`), чтобы исключить ошибки из-за перехода на летнее время.
3. `trainedToday = uniqueDays.has(todayDayIndex)`.
4. `bestStreak`: максимальная длина непрерывной последовательности `dayIndex` (+1 каждый день).
5. `currentStreak`:
   - Если `trainedToday === true`: длина непрерывной цепочки назад от `todayDayIndex`.
   - Если `trainedToday === false`, но `uniqueDays.has(todayDayIndex - 1)`: длина непрерывной цепочки назад от `todayDayIndex - 1` (серия за вчера ещё активна до конца сегодняшнего дня).
   - Иначе `0`.

### 3.4 Дневная активность (`getDailyActivity`)
- Строится окно ровно из `days` (по умолчанию `7`) календарных дней, заканчиваясь локальным днём `now`.
- Для каждого дня суммируются `sessionsCount` и `durationSec`; поле `minutes = Math.round(totalDurationSec / 60)`.
- Короткая метка дня: `'Пн'..'Вс'` при `days <= 7`, либо `'DD.MM'` при `days > 7`.

### 3.5 Прогресс по программе (`getProgramProgress`)
- `totalCount = program.lessons.length`
- `completedSet` строится по пересечению `enrollment?.completedLessonIds` с существующими `lesson.id` программы.
- `completedCount = completedSet.size`
- `percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0`
- `nextLesson`: первый урок программы (по порядку массива `lessons`, отсортированного по `week`, затем `order`), чей `id` не входит в `completedSet`, или `null`, если все пройдены.
- `isCompleted = totalCount > 0 && completedCount === totalCount`.

---

## 4. Замечания для Android (Kotlin / Room)

- При реализации на Android рекомендуется хранить вложения в `AppDatabase` через `@Entity` (`PetEntity`, `EnrollmentEntity`, `TrainingSessionEntity`, `MasteryEntity`) и использовать `@TypeConverter` для списков (`List<String>`, `List<MotivationTag>`).
- Изображения аватаров на Android предпочтительно сохранять во внутреннее хранилище (`filesDir/avatars/{petId}.jpg`) и при экспорте в общий JSON кодировать в Base64 Data URL (`data:image/jpeg;base64,...`), а при импорте — декодировать обратно или хранить как строку.
- Статические каталоги упражнений (`exercises`), программ (`programs`) и справочника (`guides`) в обеих платформах поставляются локально с приложением и адресуются по стабильным строковым `id`.
