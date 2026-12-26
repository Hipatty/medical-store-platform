export interface OptimizedImageResult {
  blob: Blob;
  fileName: string;
  contentType: string;
  originalSizeKB: number;
  optimizedSizeKB: number;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_RAW_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB max input

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return "Only JPG, PNG, or WebP images are allowed.";
  }
  if (file.size > MAX_RAW_SIZE_BYTES) {
    return "Image size must be under 5 MB.";
  }
  return null;
}

export async function optimizePharmacistPhoto(
  file: File,
  maxDimension = 400,
  quality = 0.82
): Promise<OptimizedImageResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const imageBitmap = await createImageBitmap(file);
  const { width, height } = imageBitmap;

  // Calculate aspect-ratio safe dimensions
  let targetWidth = width;
  let targetHeight = height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      targetWidth = maxDimension;
      targetHeight = Math.round((height / width) * maxDimension);
    } else {
      targetHeight = maxDimension;
      targetWidth = Math.round((width / height) * maxDimension);
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    imageBitmap.close();
    throw new Error("Could not initialize image optimizer.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  // Prefer WebP for smallest file size, fallback to JPEG
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          canvas.toBlob(
            (fallback) => {
              if (fallback) resolve(fallback);
              else reject(new Error("Image compression failed."));
            },
            "image/jpeg",
            quality
          );
        }
      },
      "image/webp",
      quality
    );
  });

  const isWebp = blob.type === "image/webp";
  const extension = isWebp ? "webp" : "jpg";
  const fileName = `pharmacist-${Date.now()}.${extension}`;

  return {
    blob,
    fileName,
    contentType: blob.type || "image/jpeg",
    originalSizeKB: Math.round(file.size / 1024),
    optimizedSizeKB: Math.max(1, Math.round(blob.size / 1024)),
  };
}