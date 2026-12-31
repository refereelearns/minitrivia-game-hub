import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { ADVISORY_MODEL } from "./config";
import { AdvisoryProviderError, type AdvisoryProvider } from "./provider";
import { advisoryResponseSchema } from "./schemas";
export const advisoryResponseJsonSchema = z.toJSONSchema(advisoryResponseSchema);
const notBilledCodes = new Set([
  "configuration_error",
  "authentication_error",
  "request_rejected",
  "permission_denied",
  "payment_required",
]);
// Real Lovable AI Gateway adapter. Server-only, no tools, no retries, one request per call.
// Reached only through runAdvisory after every gate and the budget reservation have passed.
export const gatewayAdvisoryProvider: AdvisoryProvider = {
  id: "lovable-ai-gateway",
  async complete(request) {
    if (request.model !== ADVISORY_MODEL.id)
      throw new AdvisoryProviderError("Model is not the verified advisory model.", "NOT_BILLED");
    try {
      const stream = await streamResponse(
        {
          model: "openai/gpt-6.1-sol",
          instructions: request.instructions,
          input: [{ role: "user", content: request.input }],
          max_output_tokens: request.maxOutputTokens,
          reasoning: { effort: "low" },
          text: {
            format: {
              type: "json_schema",
              name: "director_advisory",
              schema: advisoryResponseJsonSchema,
              strict: true,
            },
          },
        },
        { maxRetries: 0, runId: request.requestId, ...(request.signal ? { signal: request.signal } : {}) },
      );
      let text = "";
      let usage = null;
      for await (const event of stream) {
        if (event.type === "response.output_text.done") text = event.text;
        if (event.type === "response.completed" || event.type === "response.incomplete") {
          const reported = event.response.usage;
          if (reported)
            usage = { inputTokens: reported.input_tokens, outputTokens: reported.output_tokens };
          // Terminal event is enough; do not wait indefinitely for the stream to close.
          // Incomplete text must never be treated as a successful response.
          return { text: event.type === "response.completed" ? text : "", usage };
        }
      }
      throw new AdvisoryProviderError("Response did not complete.", "UNKNOWN");
    } catch (error) {
      if (error instanceof AdvisoryProviderError) throw error;
      // Only the error class is kept; provider details and prompts are never logged.
      const notBilled = error instanceof GatewayError && notBilledCodes.has(error.code);
      throw new AdvisoryProviderError(
        "Advisory request failed.",
        notBilled ? "NOT_BILLED" : "UNKNOWN",
      );
    }
  },
};
