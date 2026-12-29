import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { profileApi } from "../api/profileApi";

/** What Lumi speaks with until the profile has loaded. */
const FIRST_VOICE = "ryan";

/** How old the walker looks. */
export type Stage = "child" | "young" | "older";

/** Learners under 12 walk as a child, from 35 as an older adult. */
export function stageOf(age: number | null | undefined): Stage {
  if (age == null) return "young";
  return age < 12 ? "child" : age < 35 ? "young" : "older";
}

export function useMyProfile() {
  return useQuery({ queryKey: ["profile"], queryFn: profileApi.get });
}

/** The voice this learner chose for Lumi. */
export function useMyVoice() {
  return useMyProfile().data?.preferred_voice ?? FIRST_VOICE;
}

/** Saves to the learner's account and shows the result everywhere at once. */
export function useSaveProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: profileApi.update,
    onSuccess: (saved) => {
      queryClient.setQueryData(["profile"], saved);
      queryClient.invalidateQueries({ queryKey: ["practice"] });
    },
  });
}
