import type { DirectorProvider } from "./types";
export const disabledProvider: DirectorProvider = {
  status: "DISABLED",
  async generate() {
    throw new Error("AI generation is disabled in V0.1; no network request was made.");
  },
};
