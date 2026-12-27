import type { StockStatus } from "@/app/admin/medicines/actions";

export type BillingSoftwarePreset = "auto" | "marg" | "vyapar" | "other";

export type TargetMedicineField =
  | "brand_name"
  | "generic_name"
  | "manufacturer"
  | "strength"
  | "dosage_form"
  | "pack_size"
  | "category"
  | "stock"
  | "mrp"
  | "ptr"
  | "ptc"
  | "requires_prescription";

export interface TargetFieldMeta {
  key: TargetMedicineField;
  label: string;
  required: boolean;
  hint: string;
}

export const TARGET_MEDICINE_FIELDS: readonly TargetFieldMeta[] = [
  {
    key: "brand_name",
    label: "Brand Name",
    required: true,
    hint: "e.g., Dolo 650, Augmentin 625 Duo",
  },
  {
    key: "generic_name",
    label: "Generic Name",
    required: false,
    hint: "e.g., Paracetamol, Amoxycillin + Clavulanic Acid",
  },
  {
    key: "manufacturer",
    label: "Manufacturer",
    required: false,
    hint: "e.g., Micro Labs, GSK (Mandatory in Hospital Mode)",
  },
  {
    key: "strength",
    label: "Strength",
    required: false,
    hint: "e.g., 650 mg, 500 mg + 125 mg, 100 ml",
  },
  {
    key: "dosage_form",
    label: "Dosage Form",
    required: false,
    hint: "e.g., Tablet, Capsule, Syrup, Injection",
  },
  {
    key: "pack_size",
    label: "Pack Size",
    required: false,
    hint: "e.g., Strip of 15 Tabs, Bottle of 100 ml",
  },
  {
    key: "category",
    label: "Category",
    required: false,
    hint: "e.g., Human, Veterinary, OTC / Wellness",
  },
  {
    key: "stock",
    label: "Stock Status",
    required: false,
    hint: "In Stock / Low Stock / Out of Stock (or Qty: 0 = Out of Stock)",
  },
  {
    key: "mrp",
    label: "MRP (₹)",
    required: false,
    hint: "e.g., 33.76, 223.17",
  },
  {
    key: "ptr",
    label: "PTR (₹)",
    required: false,
    hint: "Price to Retailer (Recommended for Hospital Mode)",
  },
  {
    key: "ptc",
    label: "PTC (₹)",
    required: false,
    hint: "Price to Customer / Selling Price",
  },
  {
    key: "requires_prescription",
    label: "Prescription Required (Rx)",
    required: false,
    hint: "Optional: Yes / No / H / H1 / X",
  },
] as const;

export type ColumnMapping = Record<TargetMedicineField, string>;

const COMMON_ALIASES: Record<TargetMedicineField, string[]> = {
  brand_name: [
    "brand name",
    "medicine name",
    "item name",
    "product name",
    "item",
    "product",
    "particulars",
    "name",
    "drug name",
  ],
  generic_name: [
    "generic name",
    "generic",
    "salt",
    "salt name",
    "composition",
    "content",
    "formula",
    "molecule",
  ],
  manufacturer: [
    "manufacturer",
    "company",
    "company name",
    "mfg",
    "mfg by",
    "mkt by",
    "make",
  ],
  strength: ["strength", "power", "mg", "dosage strength", "potency"],
  dosage_form: ["dosage form", "dosage", "form", "unit", "base unit"],
  pack_size: ["pack size", "pack", "packing", "pkg", "strip"],
  category: ["category", "item category", "group", "group name", "type"],
  stock: [
    "stock status",
    "stock",
    "closing stock",
    "current stock",
    "available stock",
    "stock qty",
    "qty",
    "quantity",
    "balance",
    "availability",
    "status",
  ],
  mrp: ["mrp", "m r p", "max retail price", "mrp rate"],
  ptr: [
    "ptr",
    "p t r",
    "purchase price",
    "purchase rate",
    "cost price",
    "p rate",
  ],
  ptc: [
    "ptc",
    "sale price",
    "selling price",
    "sale rate",
    "rate",
    "net rate",
    "customer price",
  ],
  requires_prescription: [
    "requires prescription",
    "prescription",
    "rx",
    "schedule",
    "sch",
    "schedule type",
  ],
};

const PRESET_PRIORITY_ALIASES: Record<
  Exclude<BillingSoftwarePreset, "auto" | "other">,
  Partial<Record<TargetMedicineField, string[]>>
> = {
  marg: {
    brand_name: ["item name", "name", "product name"],
    generic_name: ["salt", "composition", "salt name"],
    manufacturer: ["company", "mfg", "company name"],
    strength: ["strength", "power"],
    pack_size: ["pack", "packing"],
    mrp: ["mrp", "m r p"],
    ptr: ["ptr", "p rate", "purchase rate"],
    ptc: ["rate", "sale rate", "rate a"],
    stock: ["closing stock", "stock", "qty", "bal"],
  },
  vyapar: {
    brand_name: ["item name", "product name"],
    category: ["category", "item category"],
    dosage_form: ["base unit", "unit"],
    mrp: ["mrp"],
    ptc: ["sale price", "selling price"],
    ptr: ["purchase price"],
    stock: ["current stock", "stock qty", "opening stock", "quantity"],
  },
};

function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function createEmptyMapping(): ColumnMapping {
  return {
    brand_name: "",
    generic_name: "",
    manufacturer: "",
    strength: "",
    dosage_form: "",
    pack_size: "",
    category: "",
    stock: "",
    mrp: "",
    ptr: "",
    ptc: "",
    requires_prescription: "",
  };
}

export function autoMapColumns(
  headers: string[],
  preset: BillingSoftwarePreset = "auto"
): ColumnMapping {
  const mapping = createEmptyMapping();
  const normalizedHeaders = headers.map((h) => ({
    raw: h,
    norm: normalizeHeader(h),
  }));
  const usedHeaders = new Set<string>();

  for (const field of TARGET_MEDICINE_FIELDS) {
    const presetAliases =
      preset === "marg" || preset === "vyapar"
        ? PRESET_PRIORITY_ALIASES[preset][field.key] ?? []
        : [];
    const aliases = [...presetAliases, ...COMMON_ALIASES[field.key]];

    let matched = normalizedHeaders.find(
      (h) => !usedHeaders.has(h.raw) && aliases.includes(h.norm)
    );

    if (!matched) {
      matched = normalizedHeaders.find(
        (h) =>
          !usedHeaders.has(h.raw) &&
          aliases.some(
            (alias) =>
              alias.length >= 3 &&
              (h.norm.includes(alias) || alias.includes(h.norm))
          )
      );
    }

    if (matched) {
      mapping[field.key] = matched.raw;
      usedHeaders.add(matched.raw);
    }
  }

  return mapping;
}

export function parsePriceCell(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw)
    .replace(/[₹$,\s]/g, "")
    .trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  if (Number.isNaN(parsed) || !Number.isFinite(parsed) || parsed < 0) {
    return null;
  }
  return Math.round(parsed * 100) / 100;
}

export function parseStockCell(raw: unknown): StockStatus {
  if (raw === null || raw === undefined) return "In Stock";
  const text = String(raw).trim().toLowerCase();
  if (!text) return "In Stock";

  if (
    text.includes("out") ||
    text === "no" ||
    text === "unavailable" ||
    text === "nil" ||
    text === "na"
  ) {
    return "Out of Stock";
  }
  if (text.includes("low") || text.includes("limited")) {
    return "Low Stock";
  }
  if (text.includes("in stock") || text === "yes" || text === "available") {
    return "In Stock";
  }

  const numeric = Number(text.replace(/,/g, ""));
  if (!Number.isNaN(numeric) && Number.isFinite(numeric)) {
    if (numeric <= 0) return "Out of Stock";
    if (numeric <= 5) return "Low Stock";
    return "In Stock";
  }

  return "In Stock";
}

export function parsePrescriptionCell(raw: unknown): boolean {
  if (raw === null || raw === undefined) return false;
  const text = String(raw).trim().toLowerCase();
  if (!text) return false;

  return (
    text === "yes" ||
    text === "true" ||
    text === "1" ||
    text === "rx" ||
    text === "y" ||
    text.includes("schedule h") ||
    text.includes("schedule x") ||
    text === "h" ||
    text === "h1" ||
    text === "x"
  );
}