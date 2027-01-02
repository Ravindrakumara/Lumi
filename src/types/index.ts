// Mirrors the backend's Pydantic models (domain/models/*.py) and the
// shapes web/server.py actually returns - kept in sync by hand since the
// two are separate codebases; if a backend field changes, update here too.

export type LessonLevel = "primary" | "secondary" | "college" | "professional";

export type ExerciseType =
  | "multiple_choice"
  | "fill_blank"
  | "essay"
  | "speaking"
  | "listening"
  | "conversation";

export interface Exercise {
  id: string;
  type: ExerciseType;
  question: string;
  context?: string | null;
  choices?: string[] | null;
  points: number;
  difficulty: number;
  hint?: string | null;
}

// Summary shape returned by GET /api/lessons (not the full lesson detail).
export interface LessonSummary {
  id: string;
  level: LessonLevel;
  title: string;
  description: string;
  topic: string;
  difficulty: number;
  duration_minutes: number;
  exercise_count: number;
  max_score: number;
  // CEFR band this lesson targets, set by the Adaptive Assessment Engine's
  // counterpart tag in the admin editor. null = untagged, meaning the
  // lesson is open to every learner regardless of their measured level.
  cefr_level: string | null;
  // Position in the curriculum; drives what is offered after this lesson.
  sequence: number | null;
  is_locked: boolean;
  is_completed: boolean;
  score: number;
  locked_reason: string | null;
}

// Full shape returned by GET /api/lessons/:id.
export interface LessonDetail extends Omit<LessonSummary, "exercise_count"> {
  introduction: string;
  examples: string[];
  key_points: string[];
  exercises: Exercise[];
  prerequisites: string[];
  /** Why there are no speaking questions in this plan, or null. */
  speaking_closed: string | null;
}

export interface LessonProgress {
  user_id: string;
  lesson_id: string;
  exercises_attempted: number;
  exercises_passed: number;
  score: number;
  max_score: number;
  is_completed: boolean;
  started_at?: string | null;
  completed_at?: string | null;
}

// The item shape /api/progress returns per lesson (LessonProgress plus
// lesson metadata merged in server-side - see web/server.py's progress()).
export interface ProgressItem extends LessonProgress {
  title: string;
  level: LessonLevel;
  topic: string;
  exercise_count: number;
}

export interface ProgressSummary {
  lessons_started: number;
  lessons_completed: number;
  total_score: number;
  total_max_score: number;
  completion_rate: number;
  accuracy_rate: number;
}

export interface ProgressResponse {
  summary: ProgressSummary;
  lessons: ProgressItem[];
  recommendations: {
    weak_topics: string[];
    next_lesson: { id: string; title: string; level: LessonLevel; topic: string } | null;
  };
}

export interface ExerciseResult {
  success: boolean;
  /** Null: the learner could not speak now. */
  is_correct: boolean | null;
  score: number;
  feedback: string;
  /** Only told after the learner has answered. */
  correct_answer?: string | null;
  explanation?: string;
}

export interface VocabularyWord {
  word: string;
  topic: string;
  cefr_level: string | null;
  lesson_id: string;
  lesson_title: string;
  meaning: string;
  /** The full sentence, or "" when the word was an answer on its own. */
  example: string;
  /** Dictionary symbols, British. */
  uk: string | null;
  /** An easy spelling with the strong part in capitals: "in-fer-MAY-shun". */
  say: string | null;
}

export interface Achievement {
  title: string;
  description: string;
  status: "done" | "in_progress";
  progress: string;
}

export interface Voice {
  key: string;
  id: string;
  name: string;
  accent: string;
  gender: string;
}

export type VoiceMode = "auto" | "online" | "offline";

// Mirrors domain/models/user.py's UserResponse (never the full User -
// that includes password_hash, which the backend never sends over the wire).
export interface User {
  id: string;
  email: string;
  name: string;
  created_at: string;
  last_login: string | null;
  is_active: boolean;
  is_admin: boolean;
  admin_role: AdminRole | null;
  totp_enabled: boolean;
}

// Mirrors web/auth_routes.py's ADMIN_ROLES. Only meaningful when is_admin
// is true.
export type AdminRole = "root_admin" | "manager" | "receptionist" | "it_admin";

export interface AuthResponse {
  token: string;
  user: User;
  /** Something the person has to know about this login. */
  notice?: string;
}

// --- TOTP two-factor auth (see web/auth_routes.py, web/totp_routes.py) --

export interface TotpRequiredResponse {
  totp_required: true;
  totp_pending_token: string;
}

// /api/auth/login (and the Google OAuth login) return one or the other
// depending on whether the account is an admin with TOTP enabled.
export type LoginResult = AuthResponse | TotpRequiredResponse;

export interface TotpSetupResponse {
  secret: string;
  otpauth_uri: string;
}

export interface RagDocument {
  name: string;
  size_bytes: number;
}

export interface RagDocumentsResponse {
  backend: string;
  documents: RagDocument[];
}

export interface RagUploadResponse {
  saved: string;
  indexed_chunks: number | null;
  note?: string;
}

// --- Profile / Program (see web/profile_routes.py) -------------------

export interface Program {
  id: string;
  name: string;
  goal: string;
}

export type Gender = "female" | "male";

export interface Profile {
  occupation?: string | null;
  interests?: string | null;
  learning_aim?: string | null;
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  /** Worked out by the server, today, from the birth date. */
  age: number | null;
  /** "2014-05-31". Only the learner gets it. */
  birth_date: string | null;
  /** Corrected once already: only the Lumi team can change it now. */
  birth_date_locked: boolean;
  /** Asked before anything else: see features/legal/FirstThings.tsx. */
  needs: ("birth_date" | "terms" | "parent")[];
  /** After a birthday: a program that fits better. Lumi only suggests it. */
  suggested_program: Program | null;
  native_language: string | null;
  program: Program;
  learning_goals: string[];
  gender: Gender | null;
  /** Who walks the road; follows gender when that is set. */
  walker: "girl" | "boy" | null;
  preferred_voice: string;
  timezone: string;
  onboarding_completed: boolean;
  daily_talk_minutes: number;
  /** "talk": Lumi says the better sentence. "card": it is only shown. */
  corrections: "talk" | "card";
  email_messages: boolean;
  phone_messages: boolean;
  /** Their own time, for example "18:00". */
  reminder_time: string;
  // Set by the Adaptive Assessment Engine, null until the first
  // assessment completes - LearnerLayout uses this to gate the
  // dashboard behind /assessment, same as onboarding_completed.
  cefr_level: string | null;
  total_exercises_completed: number;
  total_sessions: number;
  total_learning_hours: number;
  join_date: string | null;
  last_activity_date: string | null;
}

export interface ProfileUpdateRequest {
  occupation?: string;
  interests?: string;
  learning_aim?: string;
  first_name?: string;
  last_name?: string;
  birth_date?: string;
  /** The version the learner read. */
  agreed_terms?: string;
  parent_agrees?: true;
  native_language?: string;
  program_id?: string;
  learning_goals?: string[];
  gender?: Gender;
  walker?: "girl" | "boy";
  preferred_voice?: string;
  timezone?: string;
  daily_talk_minutes?: number;
  corrections?: "talk" | "card";
  email_messages?: boolean;
  phone_messages?: boolean;
  reminder_time?: string;
  onboarding_completed?: boolean;
}

// --- Subscription (see web/subscription_routes.py) ---------------------

/** An empty limit means no limit. */
export type FeatureKey = "talk_corrections" | "lesson_speaking" | "role_play" | "growth";

export interface PlanInput {
  name: string;
  monthly_price_cents: number;
  currency: string;
  resets: "day" | "month";
  is_open: boolean;
  talk_tokens: number | null;
  lesson_tokens: number | null;
  paper_tokens: number | null;
  pronunciation_tries: number | null;
  voice_minutes: number | null;
  features: FeatureKey[];
  /** Only the plan "trial" has it. */
  trial_days: number | null;
}

export interface Tier extends PlanInput {
  id: string;
}

export interface ServiceUse {
  key: "talk" | "lesson" | "paper" | "pronunciation" | "voice";
  name: string;
  unit: "tokens" | "tries" | "minutes";
  used: number;
  limit: number | null;
}

export interface Subscription {
  tier: Tier;
  features: { key: FeatureKey; name: string; open: boolean }[];
  /** 0: no trial, or it is over. */
  trial_days_left: number;
  /** Smaller than the plan of this learner: only the platform owner can allow these. */
  lower_tier_ids: string[];
  services: ServiceUse[];
  plan_selected: boolean;
  upgrade_requested: boolean;
  requested_tier_id: string | null;
}

export interface AdminSubscriptionUpdateRequest {
  tier_id: string;
}

export interface PlanSelectionRequest {
  tier_id: string;
}

// --- Invoices (see web/invoice_routes.py) -------------------------------

export type InvoiceStatus = "unpaid" | "paid";

export interface Invoice {
  id: string;
  invoice_number: string;
  tier_id: string;
  tier_name: string;
  period_start: string;
  period_end: string;
  amount_cents: number;
  currency: string;
  chat_messages_used: number;
  voice_minutes_used: number;
  status: InvoiceStatus;
  issued_at: string;
  paid_at: string | null;
}

// --- Adaptive Assessment Engine (see web/assessment_routes.py) --------

// Mirrors infrastructure/voice/acoustic_features.py's AcousticFeatures.
export interface AcousticFeatures {
  pitch_hz: number | null;
  pace_wpm: number | null;
  pause_count: number;
  pause_ratio: number;
  voiced_ratio: number;
  confidence: number;
  /** 0-1: how clearly the words could be understood. Only with Whisper. */
  clarity?: number;
  clarity_words?: number;
}

export interface AssessmentTurn {
  role: "assistant" | "user";
  text: string;
  task?: TalkTask | null;
}

/** What the learner does now: describe a picture, or talk alone. */
export interface TalkTask {
  kind: "picture" | "topic";
  id: number;
  picture: string | null;
}

export interface AssessmentSessionState {
  id: string;
  status: "in_progress" | "completed" | "abandoned";
  transcript: AssessmentTurn[];
  started_at: string;
  last_activity_at: string;
}

export interface DimensionScore {
  score: number | null; // null when this skill was not tested
  evidence: string;
}

export interface AssessmentResult {
  cefr_level: string;
  vocabulary: DimensionScore;
  sentence_complexity: DimensionScore;
  grammar_accuracy: DimensionScore;
  fluency_hesitation: DimensionScore;
  pronunciation: DimensionScore;
  listening?: DimensionScore | null;
  /** What they said about the picture; empty without one. */
  picture: string;
  low_confidence: boolean;
  capped_at_max: boolean;
}

export interface AssessmentRespondResponse {
  session_id: string;
  reply: string;
  completed: boolean;
  task: TalkTask | null;
  result: AssessmentResult | null;
}
