export interface DirectorProvider {
  readonly status: "DISABLED" | "READY";
  generate(input: unknown): Promise<never>;
}
