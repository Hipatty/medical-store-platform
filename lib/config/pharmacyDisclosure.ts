export const DEFAULT_STOCK_OUTDATED_DAYS = 7;

export interface PharmacyDisclosurePolicy {
  mode: "hospital" | "retail";
  showPtr: boolean;
  showPtc: boolean;
  showMrp: boolean;
  showManufacturerMandatory: boolean;
  /**
   * Mandatory regulatory disclosure fields cannot be hidden
   * by any store owner UI toggle.
   */
  readonly allowOwnerToHideMandatoryFields: false;
  readonly mandatoryFields: readonly string[];
}

export function getPharmacyDisclosurePolicy(
  isHospitalPharmacy: boolean
): PharmacyDisclosurePolicy {
  if (isHospitalPharmacy) {
    return {
      mode: "hospital",
      showPtr: true,
      showPtc: true,
      showMrp: true,
      showManufacturerMandatory: true,
      allowOwnerToHideMandatoryFields: false,
      mandatoryFields: [
        "brand_name",
        "manufacturer",
        "ptr",
        "ptc",
        "mrp",
      ] as const,
    };
  }

  return {
    mode: "retail",
    showPtr: false,
    showPtc: true,
    showMrp: true,
    showManufacturerMandatory: false,
    allowOwnerToHideMandatoryFields: false,
    mandatoryFields: [
      "brand_name",
      "generic_name",
      "stock_status",
      "mrp",
    ] as const,
  };
}

/**
 * Configurable stock freshness deadline (in days).
 * Override via NEXT_PUBLIC_STOCK_OUTDATED_DAYS in .env.local as per official norms.
 */
export function getStockOutdatedThresholdDays(): number {
  const envValue = process.env.NEXT_PUBLIC_STOCK_OUTDATED_DAYS;
  if (envValue) {
    const parsed = Number(envValue);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return DEFAULT_STOCK_OUTDATED_DAYS;
}

export function isStockOutdated(
  updatedAt: string | null,
  thresholdDays: number = getStockOutdatedThresholdDays()
): boolean {
  if (!updatedAt) return false;

  const parsed = new Date(updatedAt);
  if (Number.isNaN(parsed.getTime())) return false;

  const thresholdMs = thresholdDays * 24 * 60 * 60 * 1000;
  return Date.now() - parsed.getTime() > thresholdMs;
}

export interface PlatformBrandingConfig {
  enabled: boolean;
  companyName: string;
  companyUrl: string | null;
}

/**
 * Configurable footer platform branding ("Powered by [Company Name]").
 * Can be controlled globally via .env.local or overridden per store
 * according to the client agreement.
 */
export function getPlatformBrandingConfig(
  storeOverride?: boolean | null
): PlatformBrandingConfig {
  const envEnabled =
    process.env.NEXT_PUBLIC_SHOW_PLATFORM_BRANDING?.toLowerCase() !== "false";

  const enabled =
    typeof storeOverride === "boolean" ? storeOverride : envEnabled;

  const companyName =
    process.env.NEXT_PUBLIC_PLATFORM_BRANDING_NAME?.trim() ||
    "Your Company Name";

  const companyUrl =
    process.env.NEXT_PUBLIC_PLATFORM_BRANDING_URL?.trim() || null;

  return {
    enabled,
    companyName,
    companyUrl,
  };
}