export interface MedicineIdentityFields {
  brand_name: string | null | undefined;
  strength?: string | null | undefined;
  dosage_form?: string | null | undefined;
  pack_size?: string | null | undefined;
  manufacturer?: string | null | undefined;
}

function normalizeTextPart(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Normalizes strength/pack strings so "650 mg" and "650mg" match,
 * while "500 mg" and "650 mg" remain strictly distinct.
 */
function normalizeMeasurePart(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .trim()
    .toLowerCase()
    .replace(/(\d)\s+([a-z])/g, "$1$2")
    .replace(/[^a-z0-9+.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Builds a composite identity key from:
 * Brand Name + Strength + Dosage Form + Pack Size + Manufacturer
 */
export function buildMedicineIdentityKey(
  item: MedicineIdentityFields
): string {
  const brand = normalizeTextPart(item.brand_name);
  const strength = normalizeMeasurePart(item.strength);
  const dosageForm = normalizeTextPart(item.dosage_form);
  const packSize = normalizeMeasurePart(item.pack_size);
  const manufacturer = normalizeTextPart(item.manufacturer);

  return [brand, strength, dosageForm, packSize, manufacturer].join("|");
}

/**
 * Formats a readable label for duplicate warnings in the UI.
 */
export function formatMedicineIdentityLabel(
  item: MedicineIdentityFields
): string {
  const name = (item.brand_name ?? "").trim() || "Unknown Medicine";
  const extras = [
    item.strength?.trim(),
    item.dosage_form?.trim(),
    item.pack_size?.trim(),
    item.manufacturer?.trim(),
  ].filter((part): part is string => Boolean(part));

  return extras.length > 0 ? `${name} (${extras.join(", ")})` : name;
}