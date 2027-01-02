import { client } from "./client";
import type { Profile, ProfileUpdateRequest, Program } from "../types";

export const profileApi = {
  get: (): Promise<Profile> => client.get("/profile").then((r) => r.data),

  update: (body: ProfileUpdateRequest): Promise<Profile> =>
    client.put("/profile", body).then((r) => r.data),

  /** Only the owner, for a learner who cannot correct it any more. */
  setBirthDate: (userId: string, birth_date: string): Promise<void> =>
    client.put(`/admin/users/${userId}/birth-date`, { birth_date }).then(() => undefined),

  listPrograms: (): Promise<Program[]> =>
    client.get("/programs").then((r) => r.data.programs),
};
