import "server-only";

import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { randomBytes } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { boards, slides } from "@/db/schema";
import { BusinessError } from "@/lib/errors";
import { createR2Client, getR2BucketName } from "@/lib/storage/r2";

const MAX_SLIDE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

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

  try {
    const [slide] = await db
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
        createdAt: slides.createdAt,
      });
    return slide;
  } catch (error) {
    await r2
      .send(new DeleteObjectCommand({ Bucket: bucket, Key: objectKey }))
      .catch(() => undefined);
    throw error;
  }
}
