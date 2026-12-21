"use client";

import { useRef, type ChangeEvent } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export function validateSlideFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return "Please choose a JPEG, PNG, or WebP image.";
  }
  if (file.size < 1) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_SIZE_BYTES) {
    return "Image must be 10 MB or smaller.";
  }
  return null;
}

export function SlideUploadControl({
  uploading,
  disabled,
  label = "Upload image",
  variant = "primary",
  onFileSelected,
  onValidationError,
}: {
  uploading: boolean;
  disabled?: boolean;
  label?: string;
  variant?: "primary" | "secondary";
  onFileSelected: (file: File) => void;
  onValidationError: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset input so selecting the same file again still triggers onChange
    event.target.value = "";
    if (!file || uploading) return;

    const validationError = validateSlideFile(file);
    if (validationError) {
      onValidationError(validationError);
      return;
    }
    onFileSelected(file);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        disabled={uploading || disabled}
        className="sr-only"
        aria-label="Upload whiteboard photograph"
      />
      <Button
        variant={variant}
        loading={uploading}
        disabled={disabled || uploading}
        onClick={() => inputRef.current?.click()}
      >
        {!uploading ? (
          <Upload className="h-4 w-4" aria-hidden="true" />
        ) : null}
        <span>{uploading ? "Uploading & transcribing…" : label}</span>
      </Button>
    </>
  );
}
