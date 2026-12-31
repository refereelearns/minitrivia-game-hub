export interface AdvisoryProviderRequest {
  requestId: string;
  model: string;
  instructions: string;
  input: string;
  maxOutputTokens: number;
  signal?: AbortSignal;
}
export interface AdvisoryUsage {
  inputTokens: number;
  outputTokens: number;
}
export interface AdvisoryProviderResult {
  text: string;
  usage: AdvisoryUsage | null;
}
// billing NOT_BILLED: rejected before execution. UNKNOWN: may have run and been billed.
export class AdvisoryProviderError extends Error {
  constructor(
    message: string,
    readonly billing: "NOT_BILLED" | "UNKNOWN",
  ) {
    super(message);
  }
}
export interface AdvisoryProvider {
  readonly id: string;
  complete(request: AdvisoryProviderRequest): Promise<AdvisoryProviderResult>;
}
// Separate from the production generation provider in ../providers. Makes no network request.
export const disabledAdvisoryProvider: AdvisoryProvider = {
  id: "disabled",
  async complete() {
    throw new AdvisoryProviderError(
      "Advisory provider is disabled; no request was made.",
      "NOT_BILLED",
    );
  },
};
