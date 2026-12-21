import "server-only";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { randomBytes } from "node:crypto";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { boards, slides } from "@/db/schema";
import { BusinessError } from "@/lib/errors";
import { createR2Client, getR2BucketName } from "@/lib/storage/r2";
import { getAiCredentialForServer } from "@/services/ai-credentials.service";
import {
  GeminiTranscriptionError,
  transcribeWhiteboard,
} from "@/services/gemini.service";

function formatTranscriptionFailure(error: unknown): string {
  if (error instanceof GeminiTranscriptionError) {
    switch (error.code) {
      case "auth":
        return "Gemini rejected your API key. Check your key in AI Settings and try again.";
      case "quota":
        return "Gemini rate limit or quota exceeded. Wait a moment or check your billing, then retry.";
      case "model":
        return "Configured Gemini models were unavailable for your API key. Check your key permissions and try again.";
      case "timeout":
        return "Gemini timed out while reading this image. The original image is saved; please try again.";
      case "invalid_output":
        return "Gemini returned an unexpected response format. The original image is saved; please retry.";
      case "network":
        return "Could not reach Gemini. The original image is saved; please try again.";
      default:
        break;
    }
  }
  return "AI transcription failed. The original image is saved; check your Gemini credentials and try again.";
}

const MAX_SLIDE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validateIds(...ids: string[]) {
  if (ids.some((id) => !UUID_PATTERN.test(id))) {
    throw new BusinessError("Invalid resource ID", 400);
  }
}

export async function createBoard(userId: string, name: unknown) {
  if (typeof name !== "string" || !name.trim() || name.trim().length > 120) {
    throw new BusinessError(
      "Board name must be between 1 and 120 characters",
      400,
    );
  }
  const [board] = await db
    .insert(boards)
    .values({ userId, name: name.trim() })
    .returning({
      id: boards.id,
      name: boards.name,
      createdAt: boards.createdAt,
    });
  return board;
}

export async function listBoards(userId: string) {
  return db
    .select({
      id: boards.id,
      name: boards.name,
      createdAt: boards.createdAt,
      updatedAt: boards.updatedAt,
    })
    .from(boards)
    .where(eq(boards.userId, userId))
    .orderBy(desc(boards.updatedAt));
}

export async function getBoard(userId: string, boardId: string) {
  validateIds(boardId);
  const [board] = await db
    .select({
      id: boards.id,
      name: boards.name,
      createdAt: boards.createdAt,
      updatedAt: boards.updatedAt,
    })
    .from(boards)
    .where(and(eq(boards.id, boardId), eq(boards.userId, userId)))
    .limit(1);
  if (!board) throw new BusinessError("Board not found", 404);
  const boardSlides = await db
    .select({
      id: slides.id,
      position: slides.position,
      imageContentType: slides.imageContentType,
      imageSizeBytes: slides.imageSizeBytes,
      processingStatus: slides.processingStatus,
      transcript: slides.transcript,
      processingError: slides.processingError,
      createdAt: slides.createdAt,
      updatedAt: slides.updatedAt,
    })
    .from(slides)
    .where(eq(slides.boardId, boardId))
    .orderBy(slides.position);
  return {
    ...board,
    slides: boardSlides.map((slide) => ({
      ...slide,
      imageUrl: `/api/boards/${boardId}/slides/${slide.id}/image`,
    })),
  };
}

export async function deleteBoard(userId: string, boardId: string) {
  const ownedBoard = await getBoard(userId, boardId);
  const r2 = createR2Client();
  const bucket = getR2BucketName();
  const objectKeys = await db
    .select({ key: slides.imageObjectKey })
    .from(slides)
    .where(eq(slides.boardId, boardId));
  for (const { key } of objectKeys) {
    await r2.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }
  await db
    .delete(boards)
    .where(and(eq(boards.id, ownedBoard.id), eq(boards.userId, userId)));
}

export async function deleteSlide(
  userId: string,
  boardId: string,
  slideId: string,
) {
  validateIds(boardId, slideId);
  const [slide] = await db
    .select({ id: slides.id, imageObjectKey: slides.imageObjectKey })
    .from(slides)
    .innerJoin(boards, eq(slides.boardId, boards.id))
    .where(
      and(
        eq(boards.id, boardId),
        eq(boards.userId, userId),
        eq(slides.id, slideId),
      ),
    )
    .limit(1);
  if (!slide) throw new BusinessError("Slide not found", 404);
  await createR2Client().send(
    new DeleteObjectCommand({
      Bucket: getR2BucketName(),
      Key: slide.imageObjectKey,
    }),
  );
  await db.delete(slides).where(eq(slides.id, slide.id));
}

export async function getSlideImage(
  userId: string,
  boardId: string,
  slideId: string,
) {
  validateIds(boardId, slideId);
  const [slide] = await db
    .select({
      imageObjectKey: slides.imageObjectKey,
      imageContentType: slides.imageContentType,
    })
    .from(slides)
    .innerJoin(boards, eq(slides.boardId, boards.id))
    .where(
      and(
        eq(boards.id, boardId),
        eq(boards.userId, userId),
        eq(slides.id, slideId),
      ),
    )
    .limit(1);
  if (!slide) throw new BusinessError("Slide not found", 404);
  const response = await createR2Client().send(
    new GetObjectCommand({
      Bucket: getR2BucketName(),
      Key: slide.imageObjectKey,
    }),
  );
  if (!response.Body) throw new BusinessError("Image not found", 404);
  return {
    body: response.Body.transformToWebStream(),
    contentType: slide.imageContentType,
  };
}

export async function searchKnowledge(userId: string, query: string) {
  const term = `%${query}%`;
  return db
    .select({
      boardId: boards.id,
      boardName: boards.name,
      slideId: slides.id,
      position: slides.position,
      transcript: slides.transcript,
    })
    .from(slides)
    .innerJoin(boards, eq(slides.boardId, boards.id))
    .where(
      and(
        eq(boards.userId, userId),
        or(
          ilike(sql`(${slides.transcript} ->> 'transcript')`, term),
          ilike(sql`(${slides.transcript} ->> 'understandingBrief')`, term),
        ),
      ),
    )
    .orderBy(boards.name, slides.position)
    .limit(50);
}

export async function retrySlideProcessing(
  userId: string,
  boardId: string,
  slideId: string,
) {
  validateIds(boardId, slideId);
  const [slide] = await db
    .select({
      id: slides.id,
      imageObjectKey: slides.imageObjectKey,
      imageContentType: slides.imageContentType,
    })
    .from(slides)
    .innerJoin(boards, eq(slides.boardId, boards.id))
    .where(
      and(
        eq(boards.id, boardId),
        eq(boards.userId, userId),
        eq(slides.id, slideId),
      ),
    )
    .limit(1);
  if (!slide) throw new BusinessError("Slide not found", 404);
  const credential = await getAiCredentialForServer(userId);
  if (!credential || credential.provider !== "gemini" || !credential.apiKey) {
    throw new BusinessError(
      "Configure your Gemini API key before retrying",
      409,
    );
  }
  const imageResponse = await createR2Client().send(
    new GetObjectCommand({
      Bucket: getR2BucketName(),
      Key: slide.imageObjectKey,
    }),
  );
  if (!imageResponse.Body) throw new BusinessError("Image not found", 404);
  const imageBytes = Buffer.from(
    await imageResponse.Body.transformToByteArray(),
  );
  await db
    .update(slides)
    .set({
      processingStatus: "pending",
      processingError: null,
      updatedAt: new Date(),
    })
    .where(eq(slides.id, slide.id));
  try {
    const transcript = await transcribeWhiteboard(
      credential.apiKey,
      imageBytes,
      slide.imageContentType,
    );
    const [updatedSlide] = await db
      .update(slides)
      .set({
        transcript,
        processingStatus: "completed",
        processingError: null,
        updatedAt: new Date(),
      })
      .where(eq(slides.id, slide.id))
      .returning({
        id: slides.id,
        boardId: slides.boardId,
        position: slides.position,
        processingStatus: slides.processingStatus,
        transcript: slides.transcript,
        processingError: slides.processingError,
        createdAt: slides.createdAt,
      });
    return updatedSlide;
  } catch (error) {
    console.error("Slide retry transcription failed", {
      slideId: slide.id,
      code: error instanceof GeminiTranscriptionError ? error.code : "unknown",
      status: error instanceof GeminiTranscriptionError ? error.status : undefined,
    });
    const [updatedSlide] = await db
      .update(slides)
      .set({
        processingStatus: "failed",
        processingError: formatTranscriptionFailure(error),
        updatedAt: new Date(),
      })
      .where(eq(slides.id, slide.id))
      .returning({
        id: slides.id,
        boardId: slides.boardId,
        position: slides.position,
        processingStatus: slides.processingStatus,
        transcript: slides.transcript,
        processingError: slides.processingError,
        createdAt: slides.createdAt,
      });
    return updatedSlide;
  }
}

export async function addSlide(
  userId: string,
  boardId: string,
  file: File | null,
) {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      boardId,
    )
  ) {
    throw new BusinessError("Invalid board ID", 400);
  }
  if (!file) throw new BusinessError("Image file is required", 400);
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new BusinessError("Image must be JPEG, PNG, or WebP", 415);
  }
  if (file.size < 1 || file.size > MAX_SLIDE_SIZE_BYTES) {
    throw new BusinessError("Image must be at most 10 MB", 413);
  }

  const imageBytes = Buffer.from(await file.arrayBuffer());
  const isJpeg =
    imageBytes[0] === 0xff && imageBytes[1] === 0xd8 && imageBytes[2] === 0xff;
  const isPng = imageBytes
    .subarray(0, 8)
    .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isWebp =
    imageBytes.toString("ascii", 0, 4) === "RIFF" &&
    imageBytes.toString("ascii", 8, 12) === "WEBP";
  const detectedType = isJpeg
    ? "image/jpeg"
    : isPng
      ? "image/png"
      : isWebp
        ? "image/webp"
        : null;
  if (!detectedType || detectedType !== file.type) {
    throw new BusinessError(
      "Uploaded file content does not match its image type",
      415,
    );
  }

  const [board] = await db
    .select({ id: boards.id })
    .from(boards)
    .where(and(eq(boards.id, boardId), eq(boards.userId, userId)))
    .limit(1);
  if (!board) throw new BusinessError("Board not found", 404);

  const aiCredential = await getAiCredentialForServer(userId);
  if (
    !aiCredential ||
    aiCredential.provider !== "gemini" ||
    !aiCredential.apiKey
  ) {
    throw new BusinessError(
      "Configure your Gemini API key before adding a slide",
      409,
    );
  }

  const [positionResult] = await db
    .select({
      nextPosition: sql<number>`COALESCE(MAX(${slides.position}), 0) + 1`,
    })
    .from(slides)
    .where(eq(slides.boardId, boardId));
  const position = positionResult.nextPosition;
  const extension = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  }[detectedType];
  const objectKey = `${userId}/${boardId}/${randomBytes(16).toString("hex")}.${extension}`;
  const bucket = getR2BucketName();
  const r2 = createR2Client();

  await r2.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: imageBytes,
      ContentType: detectedType,
    }),
  );

  let slide: {
    id: string;
    boardId: string;
    position: number;
    processingStatus: string;
    transcript: unknown;
    processingError: string | null;
    createdAt: Date;
  };
  try {
    const [createdSlide] = await db
      .insert(slides)
      .values({
        boardId,
        position,
        imageObjectKey: objectKey,
        imageContentType: detectedType,
        imageSizeBytes: file.size,
        processingStatus: "pending",
      })
      .returning({
        id: slides.id,
        boardId: slides.boardId,
        position: slides.position,
        processingStatus: slides.processingStatus,
        transcript: slides.transcript,
        processingError: slides.processingError,
        createdAt: slides.createdAt,
      });
    slide = createdSlide;
  } catch (error) {
    await r2
      .send(new DeleteObjectCommand({ Bucket: bucket, Key: objectKey }))
      .catch(() => undefined);
    throw error;
  }

  try {
    const transcript = await transcribeWhiteboard(
      aiCredential.apiKey,
      imageBytes,
      detectedType,
    );
    const [processedSlide] = await db
      .update(slides)
      .set({
        transcript,
        processingStatus: "completed",
        processingError: null,
        updatedAt: new Date(),
      })
      .where(eq(slides.id, slide.id))
      .returning({
        id: slides.id,
        boardId: slides.boardId,
        position: slides.position,
        processingStatus: slides.processingStatus,
        transcript: slides.transcript,
        processingError: slides.processingError,
        createdAt: slides.createdAt,
      });
    return processedSlide;
  } catch (error) {
    console.error("Slide upload transcription failed", {
      slideId: slide.id,
      code: error instanceof GeminiTranscriptionError ? error.code : "unknown",
      status: error instanceof GeminiTranscriptionError ? error.status : undefined,
    });
    const [failedSlide] = await db
      .update(slides)
      .set({
        processingStatus: "failed",
        processingError: formatTranscriptionFailure(error),
        updatedAt: new Date(),
      })
      .where(eq(slides.id, slide.id))
      .returning({
        id: slides.id,
        boardId: slides.boardId,
        position: slides.position,
        processingStatus: slides.processingStatus,
        transcript: slides.transcript,
        processingError: slides.processingError,
        createdAt: slides.createdAt,
      });
    return failedSlide;
  }
}
