export const STORAGE_BUCKETS = {
  STORE_LOGOS: "store-logos",
  PHARMACIST_PHOTOS: "pharmacist-photos",
  STOCK_IMPORTS: "stock-imports",
} as const;

export const IMAGE_VALIDATION_RULES = {
  maxSizeBytes: 2 * 1024 * 1024, // 2 MB
  maxSizeLabel: "2 MB",
  allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"] as const,
  allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"] as const,
};

export const STOCK_FILE_VALIDATION_RULES = {
  maxSizeBytes: 5 * 1024 * 1024, // 5 MB
  maxSizeLabel: "5 MB",
  allowedMimeTypes: [
    "text/csv",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ] as const,
  allowedExtensions: [".csv", ".xls", ".xlsx"] as const,
};

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

function hasAllowedExtension(
  fileName: string,
  allowedExtensions: readonly string[]
): boolean {
  const lowerName = fileName.toLowerCase();
  return allowedExtensions.some((ext) => lowerName.endsWith(ext));
}

export function validateImageFile(file: File): FileValidationResult {
  const isMimeValid = (
    IMAGE_VALIDATION_RULES.allowedMimeTypes as readonly string[]
  ).includes(file.type);
  const isExtValid = hasAllowedExtension(
    file.name,
    IMAGE_VALIDATION_RULES.allowedExtensions
  );

  if (!isMimeValid || !isExtValid) {
    return {
      valid: false,
      error: "Only JPG, PNG, and WebP images are allowed.",
    };
  }

  if (file.size > IMAGE_VALIDATION_RULES.maxSizeBytes) {
    return {
      valid: false,
      error: `Image size must be less than ${IMAGE_VALIDATION_RULES.maxSizeLabel}.`,
    };
  }

  return { valid: true };
}

export function validateStockImportFile(file: File): FileValidationResult {
  const isMimeValid =
    file.type === "" ||
    (STOCK_FILE_VALIDATION_RULES.allowedMimeTypes as readonly string[]).includes(
      file.type
    );
  const isExtValid = hasAllowedExtension(
    file.name,
    STOCK_FILE_VALIDATION_RULES.allowedExtensions
  );

  if (!isMimeValid || !isExtValid) {
    return {
      valid: false,
      error: "Only CSV, XLS, and XLSX stock files are allowed.",
    };
  }

  if (file.size > STOCK_FILE_VALIDATION_RULES.maxSizeBytes) {
    return {
      valid: false,
      error: `Stock file size must be less than ${STOCK_FILE_VALIDATION_RULES.maxSizeLabel}.`,
    };
  }

  return { valid: true };
}