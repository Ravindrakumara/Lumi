import type { Gender } from "../types";
import type { SelectOption } from "../components/atoms/Select";

// Predefined, tap-to-select instead of typed - faster for onboarding and
// keeps answers to a known set the backend/analytics can act on later.
export const GOAL_OPTIONS: string[] = [
  "Everyday conversation",
  "Improve speaking",
  "Improve writing",
  "Build vocabulary",
  "Grammar accuracy",
  "Listening comprehension",
  "Prepare for an exam",
  "Workplace English",
  "School or university",
  "Interview practice",
  "Confidence speaking in public",
];

/** The first question to a new learner. `aim` is what Lumi remembers in talks. */
export const REASONS = [
  { name: "An exam, such as IELTS", goal: "Prepare for an exam", aim: "to pass an English exam such as IELTS" },
  { name: "My work", goal: "Workplace English", aim: "to use English at work" },
  { name: "A job interview", goal: "Interview practice", aim: "to do well in a job interview in English" },
  { name: "School or university", goal: "School or university", aim: "to do better at school or university" },
  { name: "Daily life and travel", goal: "Everyday conversation", aim: "to speak English in daily life and travel" },
];

export const NATIVE_LANGUAGE_OPTIONS: SelectOption[] = [
  { value: "Tamil", label: "Tamil" },
  { value: "Sinhala", label: "Sinhala" },
  { value: "Hindi", label: "Hindi" },
  { value: "Telugu", label: "Telugu" },
  { value: "Malayalam", label: "Malayalam" },
  { value: "Kannada", label: "Kannada" },
  { value: "Bengali", label: "Bengali" },
  { value: "Urdu", label: "Urdu" },
  { value: "Arabic", label: "Arabic" },
  { value: "Mandarin Chinese", label: "Mandarin Chinese" },
  { value: "Spanish", label: "Spanish" },
  { value: "French", label: "French" },
  { value: "Other", label: "Other" },
];

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "female", label: "Girl or woman" },
  { value: "male", label: "Boy or man" },
];
