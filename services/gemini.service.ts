import "server-only";

import {
  validateWhiteboardTranscript,
  whiteboardTranscriptJsonSchema,
} from "@/services/transcript.schema";

const DEFAULT_MODEL = "gemini-3.8-flash";

const WHITEBOARD_PROMPT = `Read this whiteboard image and return its content in the requested JSON format.

Transcribe all readable text from the whole image. Preserve the original wording and line breaks where practical. Do not invent unreadable words; write [unclear] in the transcript when needed.

Write a short plain-text understandingBrief describing the board's overall meaning.

Represent the ideas as a mind map. Use parentId for the main idea and its sub-ideas. Use connections only for relationships that are not already expressed by parent-child structure. Give every node a unique ID, and make all parent and connection references point to existing node IDs.

If there is no clear mind map structure, return empty nodes and connections rather than inventing relationships.`;

type InteractionResponse = {
  output_text?: unknown;
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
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

export async function transcribeWhiteboard(
  apiKey: string,
  image: Buffer,
  mimeType: string,
) {
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/interactions",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
        "Api-Revision": "2026-05-20",
      },
      body: JSON.stringify({
        model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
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

  if (!response.ok) {
    throw new Error("Gemini could not transcribe the image");
  }

  let interaction: InteractionResponse;
  try {
    interaction = (await response.json()) as InteractionResponse;
  } catch {
    throw new Error("Gemini returned an invalid response");
  }

  const outputText = getOutputText(interaction);
  if (!outputText) throw new Error("Gemini returned no transcript");

  let output: unknown;
  try {
    output = JSON.parse(outputText);
  } catch {
    throw new Error("Gemini returned malformed transcript JSON");
  }

  return validateWhiteboardTranscript(output);
}
