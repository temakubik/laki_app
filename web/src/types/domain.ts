export type PetSpecies = 'dog' | 'cat' | 'other';
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
export type ExerciseCategory = 'obedience' | 'city' | 'tricks' | 'control' | 'care';
export type MasteryStatus = 'not_started' | 'learning' | 'practicing' | 'mastered';
export type MotivationTag = 'treats' | 'toys' | 'praise' | 'play' | 'sniffing';

export interface Pet {
  id: string;
  name: string;
  species: PetSpecies;
  breed: string;
  birthDate?: string; // YYYY-MM-DD
  weightKg?: number;
  gender?: 'male' | 'female';
  avatarUrl: string;  // Data URL или '/images/avatar-dog.png' | '/images/avatar-cat.png' | '/images/avatar-other.png'
  skillLevel: SkillLevel;
  motivations: MotivationTag[];
  favoriteTreat?: string;
  notes?: string;
  activeProgramId?: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface ExerciseStep {
  stepNumber: number;
  title: string;
  instruction: string;
  cueTip?: string;
  rewardCriteria: string;
  troubleshootTip?: string;
}

export interface ExerciseMistake {
  mistake: string;
  fix: string;
}

export interface Exercise {
  id: string;
  title: string;
  commandCue: string;
  gestureCue: string;
  species: PetSpecies[];
  category: ExerciseCategory;
  difficulty: SkillLevel;
  recommendedDurationMin: number;
  recommendedReps: number;
  equipment: string[];
  summary: string;
  whyItMatters: string;
  checklist: string[];
  steps: ExerciseStep[];
  commonMistakes: ExerciseMistake[];
  progressionTips: string[];
}

export interface ProgramLesson {
  id: string;
  week: number;
  order: number;
  exerciseId: string;
  goal: string;
  targetReps: number;
  targetSuccessRate: number;
}

export interface TrainingProgram {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  species: PetSpecies[];
  level: SkillLevel;
  durationWeeks: number;
  sessionsPerWeek: number;
  accentColor: 'pine' | 'terracotta' | 'ochre' | 'slate';
  goals: string[];
  lessons: ProgramLesson[];
}

export interface ProgramEnrollment {
  petId: string;
  programId: string;
  startedAt: string;
  completedLessonIds: string[];
  currentLessonId: string;
}

export interface TrainingSession {
  id: string;
  petId: string;
  exerciseId: string;
  programId?: string;
  lessonId?: string;
  startedAt: string;
  durationSec: number;
  repsSuccess: number;
  repsAssisted: number;
  repsMissed: number;
  successRate: number; // 0..100
  focusRating: 1 | 2 | 3 | 4 | 5;
  notes?: string;
  markLessonCompleted?: boolean;
}

export interface MasteryRecord {
  petId: string;
  exerciseId: string;
  status: MasteryStatus;
  totalSessions: number;
  bestSuccessRate: number;
  lastPracticedAt?: string;
}

export interface GuideChapter {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  readTimeMin: number;
  keyTakeaway: string;
  sections: { heading: string; body: string; bullets?: string[] }[];
  doList?: string[];
  dontList?: string[];
}

export type ActiveTab = 'today' | 'pets' | 'programs' | 'library' | 'progress';

export interface ActiveSessionConfig {
  petId: string;
  exerciseId: string;
  programId?: string;
  lessonId?: string;
}

export interface AppState {
  schemaVersion: number;
  pets: Pet[];
  selectedPetId: string | null;
  enrollments: ProgramEnrollment[];
  sessions: TrainingSession[];
  mastery: MasteryRecord[];
  soundEnabled: boolean;
}
