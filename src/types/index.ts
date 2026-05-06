export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type TrainingGoal = 'strength' | 'hypertrophy' | 'neutral';
export type FocusLift = 'squat' | 'deadlift' | 'bench';
export type Gender = 'male' | 'female' | 'non-binary' | 'prefer_not_to_say';

export type SessionStatus = 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED';
export type BlockType = 'accumulation' | 'intensification' | 'peaking' | 'deload' | 'pr_week';
export type ExerciseType = 'MAIN' | 'ACCESSORY';

export type AnalysisClass =
  | 'squat_good'
  | 'squat_bad_knee_cave'
  | 'squat_bad_butt_wink'
  | 'squat_bad_forward_lean'
  | 'squat_bad_shallow_depth'
  | 'squat_bad_heel_rise'
  | 'not_squat';

export type AnalysisResultStatus =
  | 'GOOD_FORM'
  | 'BAD_FORM'
  | 'NOT_A_SQUAT'
  | 'ANALYSIS_UNCLEAR'
  | 'VIDEO_REJECTED';

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  age: number;
  weightKg: number;
  heightCm: number;
  experienceLevel: ExperienceLevel;
  trainingDaysPerWeek: 2 | 3 | 4 | 5;
  goal: TrainingGoal;
  focusLifts: FocusLift[];
}

export interface UserSettings {
  coachName: string;
  datasetOptIn: boolean;
  notificationsEnabled: boolean;
}

export interface Exercise {
  id: string;
  sessionId: string;
  name: string;
  exerciseType: ExerciseType;
  slotOrder: number;
  plannedSets: number;
  plannedReps: number;
  plannedWeightKg: number;
  actualSets?: number;
  actualReps?: number;
  actualWeightKg?: number;
  rpeLogged?: number;
  completed: boolean;
}

export interface Session {
  id: string;
  programId: string;
  dayNumber: number;
  sessionOrder: number;
  status: SessionStatus;
  mainLift: FocusLift;
  exercises: Exercise[];
  startedAt?: string;
  completedAt?: string;
}

export interface Program {
  id: string;
  userId: string;
  weekNumber: number;
  blockType: BlockType;
  blockWeek: number;
  generatedAt: string;
  status: 'ACTIVE' | 'COMPLETED';
  sessions: Session[];
  rexSummaryMessage?: string;
}

export interface VideoAnalysis {
  id: string;
  userId: string;
  exerciseId?: string;
  s3Key: string;
  durationSec: number;
  classification: AnalysisClass;
  confidenceScore: number;
  resultStatus: AnalysisResultStatus;
  feedbackJson: AnalysisFeedback;
  isSaved: boolean;
  contributedToDataset: boolean;
  createdAt: string;
  expiresAt?: string;
}

export interface AnalysisFeedback {
  errorName?: string;
  whatRexSaw?: string;
  whyItMatters?: string;
  fix1?: string;
  fix2?: string;
  fix3?: string;
  ipfRule?: string;
  rexMessage?: string;
}

export interface ChatMessage {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  createdAt: string;
}
