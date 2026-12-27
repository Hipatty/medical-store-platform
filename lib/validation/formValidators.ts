export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const DEFAULT_MAX_IMAGE_SIZE_MB = 2;

const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "login",
  "logout",
  "signup",
  "register",
  "dashboard",
  "settings",
  "profile",
  "medicines",
  "licences",
  "pharmacists",
  "privacy-policy",
  "terms",
  "about",
  "contact",
  "support",
  "help",
  "super-admin",
  "superadmin",
  "robots.txt",
  "sitemap.xml",
  "favicon.ico",
  "_next",
]);

export function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function cleanOptionalText(value: unknown): string | null {
  const cleaned = cleanText(value);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * 1. Required Fields Check
 */
export function validateRequired(
  value: string,
  fieldLabel: string,
  minLength = 1
): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: false, error: `${fieldLabel} is required.` };
  }
  if (trimmed.length < minLength) {
    return {
      valid: false,
      error: `${fieldLabel} must be at least ${minLength} characters.`,
    };
  }
  return { valid: true };
}

/**
 * 2. Valid Phone Number (Indian 10-digit mobile/landline, supports +91 / 0 prefix)
 */
export function validatePhoneNumber(
  phone: string | null,
  options: { required?: boolean; label?: string } = {}
): ValidationResult {
  const label = options.label ?? "Phone Number";
  const trimmed = (phone ?? "").trim();

  if (!trimmed) {
    if (options.required) {
      return { valid: false, error: `${label} is required.` };
    }
    return { valid: true };
  }

  let digits = trimmed.replace(/[\s\-()+]/g, "");
  if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  if (!/^\d{10}$/.test(digits)) {
    return {
      valid: false,
      error: `Please enter a valid 10-digit ${label}.`,
    };
  }

  return { valid: true };
}

/**
 * 3. Valid Email Address
 */
export function validateEmail(
  email: string | null,
  options: { required?: boolean; label?: string } = {}
): ValidationResult {
  const label = options.label ?? "Email Address";
  const trimmed = (email ?? "").trim();

  if (!trimmed) {
    if (options.required) {
      return { valid: false, error: `${label} is required.` };
    }
    return { valid: true };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return {
      valid: false,
      error: `Please enter a valid ${label}.`,
    };
  }

  return { valid: true };
}

/**
 * 4. Valid Indian 6-Digit PIN Code (cannot start with 0)
 */
export function validatePinCode(pincode: string): ValidationResult {
  const trimmed = pincode.trim();
  if (!trimmed) {
    return { valid: false, error: "PIN Code is required." };
  }
  if (!/^[1-9]\d{5}$/.test(trimmed)) {
    return {
      valid: false,
      error: "Please enter a valid 6-digit Indian PIN code.",
    };
  }
  return { valid: true };
}

/**
 * 5. Valid HTTP/HTTPS URL
 */
export function validateUrl(
  url: string | null,
  options: { required?: boolean; label?: string } = {}
): ValidationResult {
  const label = options.label ?? "URL";
  const trimmed = (url ?? "").trim();

  if (!trimmed) {
    if (options.required) {
      return { valid: false, error: `${label} is required.` };
    }
    return { valid: true };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        valid: false,
        error: `${label} must start with https:// or http://.`,
      };
    }
    return { valid: true };
  } catch {
    return {
      valid: false,
      error: `Please enter a valid ${label} (starting with https:// or http://).`,
    };
  }
}

/**
 * 6. Image Type & Size Validation (Client-side file picker check)
 */
export function validateImageFile(
  file: File,
  options: { maxSizeMB?: number } = {}
): ValidationResult {
  const maxSizeMB = options.maxSizeMB ?? DEFAULT_MAX_IMAGE_SIZE_MB;
  const maxBytes = maxSizeMB * 1024 * 1024;

  if (
    !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)
  ) {
    return {
      valid: false,
      error: "Invalid image format. Only JPG, PNG, or WebP files are allowed.",
    };
  }

  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `Image size must be ${maxSizeMB} MB or smaller.`,
    };
  }

  return { valid: true };
}

/**
 * 7. Normalize Drug Licence Number for Duplicate Detection
 */
export function normalizeLicenceNumber(licenceNumber: string): string {
  return licenceNumber
    .trim()
    .toUpperCase()
    .replace(/[\s\-_/]+/g, "");
}

/**
 * 8. Generate Clean URL Slug from Store Name
 * Example: "Shri Balaji Medical Store" -> "shri-balaji-medical-store"
 */
export function generateStoreSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/**
 * 9. Validate Store URL Slug
 */
export function validateStoreSlug(slug: string): ValidationResult {
  const cleaned = slug.trim().toLowerCase();

  if (!cleaned) {
    return { valid: false, error: "Website URL slug is required." };
  }

  if (cleaned.length < 3 || cleaned.length > 60) {
    return {
      valid: false,
      error: "Website URL slug must be between 3 and 60 characters.",
    };
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleaned)) {
    return {
      valid: false,
      error:
        "Slug can only contain lowercase letters, numbers, and single hyphens (no spaces or special characters).",
    };
  }

  if (RESERVED_SLUGS.has(cleaned)) {
    return {
      valid: false,
      error: `"${cleaned}" is a reserved system URL. Please choose a different slug.`,
    };
  }

  return { valid: true };
}