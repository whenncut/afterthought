import "server-only";

import {
  validateWhiteboardTranscript,
  whiteboardTranscriptJsonSchema,
} from "@/services/transcript.schema";

const DEFAULT_MODEL = "gemini-3.8-flash";
const DEFAULT_FALLBACK_MODEL = "gemini-2.5-flash";

const WHITEBOARD_PROMPT = `Read this whiteboard image and return its content in the requested JSON format.

Transcribe all readable text from the whole image. Preserve the original wording and line breaks where practical. Do not invent unreadable words; write [unclear] in the transcript when needed.

Write a short plain-text understandingBrief describing the board's overall meaning.

Represent the ideas as a mind map. Use parentId for the main idea and its sub-ideas. Use connections only for relationships that are not already expressed by parent-child structure. Give every node a unique ID, and make all parent and connection references point to existing node IDs.

If there is no clear mind map structure, return empty nodes and connections rather than inventing relationships.`;

export type GeminiErrorCode =
  | "auth"
  | "quota"
  | "model"
  | "timeout"
  | "invalid_output"
  | "network"
  | "unknown";

export class GeminiTranscriptionError extends Error {
  constructor(
    message: string,
    readonly code: GeminiErrorCode,
    readonly status?: number,
  ) {
    super(message);
    this.name = "GeminiTranscriptionError";
  }
}

type InteractionResponse = {
  output_text?: unknown;
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
};

type GeminiErrorPayload = {
  error?: {
    code?: unknown;
    message?: unknown;
    status?: unknown;
  };
};

function getOutputText(response: InteractionResponse) {
  if (typeof response.output_text === "string") return response.output_text;
  const output = response.steps
    ?.filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .find(
      (content) => content.type === "text" && typeof content.text === "string",
    );
  return output?.text;
}

function classifyHttpStatus(status: number): GeminiErrorCode {
  if (status === 401 || status === 403) return "auth";
  if (status === 429) return "quota";
  if (status === 400 || status === 404) return "model";
  return "unknown";
}

function getModelCandidates(): string[] {
  const primary = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const fallback =
    process.env.GEMINI_FALLBACK_MODEL?.trim() || DEFAULT_FALLBACK_MODEL;
  return Array.from(new Set([primary, fallback].filter(Boolean)));
}

async function transcribeWithModel(
  model: string,
  apiKey: string,
  image: Buffer,
  mimeType: string,
) {
  let response: Response;
  try {
    response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": apiKey,
          "Api-Revision": "2026-05-20",
        },
        body: JSON.stringify({
          model,
          input: [
            { type: "text", text: WHITEBOARD_PROMPT },
            {
              type: "image",
              data: image.toString("base64"),
              mime_type: mimeType,
            },
          ],
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: whiteboardTranscriptJsonSchema,
          },
          store: false,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(60_000),
      },
    );
  } catch (error) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    console.error("Gemini request failed before response", {
      model,
      code: isTimeout ? "timeout" : "network",
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    throw new GeminiTranscriptionError(
      isTimeout
        ? "Gemini timed out while transcribing the image"
        : "Could not reach Gemini API",
      isTimeout ? "timeout" : "network",
    );
  }

  if (!response.ok) {
    let errorStatus: string | undefined;
    let errorMessage: string | undefined;
    try {
      const payload = (await response.json()) as GeminiErrorPayload;
      if (typeof payload.error?.status === "string") {
        errorStatus = payload.error.status;
      }
      if (typeof payload.error?.message === "string") {
        errorMessage = payload.error.message.slice(0, 240);
      }
    } catch {
      // Response body was not JSON.
    }

    const code = classifyHttpStatus(response.status);
    console.error("Gemini API returned non-OK response", {
      model,
      httpStatus: response.status,
      code,
      errorStatus,
      errorMessage,
    });
    throw new GeminiTranscriptionError(
      "Gemini could not transcribe the image",
      code,
      response.status,
    );
  }

  let interaction: InteractionResponse;
  try {
    interaction = (await response.json()) as InteractionResponse;
  } catch {
    console.error("Gemini returned non-JSON interaction body", { model });
    throw new GeminiTranscriptionError(
      "Gemini returned an invalid response",
      "invalid_output",
    );
  }

  const outputText = getOutputText(interaction);
  if (!outputText) {
    console.error("Gemini response contained no output text", { model });
    throw new GeminiTranscriptionError(
      "Gemini returned no transcript",
      "invalid_output",
    );
  }

  let output: unknown;
  try {
    output = JSON.parse(outputText);
  } catch {
    console.error("Gemini returned malformed transcript JSON", { model });
    throw new GeminiTranscriptionError(
      "Gemini returned malformed transcript JSON",
      "invalid_output",
    );
  }

  try {
    return validateWhiteboardTranscript(output);
  } catch (error) {
    console.error("Gemini transcript failed schema validation", {
      model,
      reason: error instanceof Error ? error.message : "ValidationError",
    });
    throw new GeminiTranscriptionError(
      "Gemini transcript failed schema validation",
      "invalid_output",
    );
  }
}

export async function transcribeWhiteboard(
  apiKey: string,
  image: Buffer,
  mimeType: string,
) {
  const models = getModelCandidates();
  let lastError: unknown;

  for (let index = 0; index < models.length; index++) {
    const model = models[index];
    try {
      return await transcribeWithModel(model, apiKey, image, mimeType);
    } catch (error) {
      lastError = error;
      const isAuthFailure =
        error instanceof GeminiTranscriptionError &&
        error.code === "auth" &&
        error.status === 401;
      const hasFallback = index < models.length - 1;
      if (isAuthFailure || !hasFallback) {
        throw error;
      }
      console.warn("Retrying Gemini transcription with fallback model", {
        failedModel: model,
        fallbackModel: models[index + 1],
      });
    }
  }

  throw lastError;
}
