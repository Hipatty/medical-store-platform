import type { StockStatus } from "@/app/admin/medicines/actions";
import type { BulkMedicineItem } from "@/app/admin/bulk-upload/actions";
import {
  parsePrescriptionCell,
  type ColumnMapping,
  type TargetMedicineField,
} from "@/lib/inventory/columnMapping";
import {
  buildMedicineIdentityKey,
  formatMedicineIdentityLabel,
} from "@/lib/inventory/medicineIdentity";

export const MAX_UPLOAD_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_UPLOAD_ROWS_LIMIT = 5000;

export interface FileMetaValidationResult {
  ok: boolean;
  errorCode?: "UNSUPPORTED_FORMAT" | "EMPTY_FILE" | "FILE_TOO_LARGE";
  title?: string;
  details?: string[];
}

export interface RowValidationIssue {
  rowNumber: number; // Excel row number (header = row 1, data starts at row 2)
  field: string;
  severity: "error" | "warning";
  message: string;
}

export interface BulkValidationSummary {
  totalRows: number;
  validCount: number;
  skippedCount: number;
  emptyNameCount: number;
  invalidPriceCount: number;
  invalidStockCount: number;
  duplicateCount: number;
  incorrectTypeCount: number;
}

export interface BulkValidationReport {
  hasRequiredColumns: boolean;
  missingRequiredColumns: string[];
  validItems: BulkMedicineItem[];
  summary: BulkValidationSummary;
  issues: RowValidationIssue[];
}

type RawRow = Record<string, unknown>;

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateUploadedFileMeta(file: File): FileMetaValidationResult {
  const lowerName = file.name.toLowerCase();
  const isSupported = lowerName.endsWith(".csv") || lowerName.endsWith(".xlsx");

  if (!isSupported) {
    return {
      ok: false,
      errorCode: "UNSUPPORTED_FORMAT",
      title: "Validation Failed — Unsupported File Format",
      details: [
        `Uploaded file "${file.name}" is not supported.`,
        "Only .csv and .xlsx files are allowed.",
      ],
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      errorCode: "EMPTY_FILE",
      title: "Validation Failed — Empty File",
      details: [
        "The selected file is 0 bytes and contains no data.",
        "Please export a valid inventory sheet from your billing software.",
      ],
    };
  }

  if (file.size > MAX_UPLOAD_FILE_SIZE_BYTES) {
    return {
      ok: false,
      errorCode: "FILE_TOO_LARGE",
      title: "Validation Failed — File Size Limit Exceeded",
      details: [
        `File size is ${formatFileSize(file.size)}, which exceeds the 10 MB maximum limit.`,
        "Please split the inventory into smaller files and upload again.",
      ],
    };
  }

  return { ok: true };
}

function validateStrictPrice(
  raw: unknown
): { valid: true; value: number | null } | { valid: false; reason: string } {
  if (raw === null || raw === undefined) {
    return { valid: true, value: null };
  }

  const str = String(raw).trim();
  if (!str) {
    return { valid: true, value: null };
  }

  const cleaned = str.replace(/[₹$,\s]/g, "");
  const num = Number(cleaned);

  if (Number.isNaN(num) || !Number.isFinite(num)) {
    return { valid: false, reason: `"${str}" is not a valid number` };
  }

  if (num < 0) {
    return { valid: false, reason: `negative price (${str}) is not allowed` };
  }

  return { valid: true, value: Math.round(num * 100) / 100 };
}

function validateStrictStockStatus(
  raw: unknown
):
  | { valid: true; status: StockStatus }
  | { valid: false; fallback: StockStatus; reason: string } {
  if (raw === null || raw === undefined) {
    return { valid: true, status: "In Stock" };
  }

  const str = String(raw).trim();
  if (!str) {
    return { valid: true, status: "In Stock" };
  }

  const lower = str.toLowerCase();

  if (
    lower === "in stock" ||
    lower === "instock" ||
    lower === "available" ||
    lower === "yes"
  ) {
    return { valid: true, status: "In Stock" };
  }

  if (lower === "low stock" || lower === "lowstock" || lower === "limited") {
    return { valid: true, status: "Low Stock" };
  }

  if (
    lower === "out of stock" ||
    lower === "outofstock" ||
    lower === "unavailable" ||
    lower === "no" ||
    lower === "nil" ||
    lower === "na"
  ) {
    return { valid: true, status: "Out of Stock" };
  }

  const numeric = Number(lower.replace(/,/g, ""));
  if (!Number.isNaN(numeric) && Number.isFinite(numeric)) {
    if (numeric < 0) {
      return {
        valid: false,
        fallback: "Out of Stock",
        reason: `negative stock quantity (${str})`,
      };
    }
    if (numeric === 0) return { valid: true, status: "Out of Stock" };
    if (numeric <= 5) return { valid: true, status: "Low Stock" };
    return { valid: true, status: "In Stock" };
  }

  return {
    valid: false,
    fallback: "In Stock",
    reason: `unrecognized stock status "${str}" (expected In Stock, Low Stock, Out of Stock, or quantity)`,
  };
}

export function validateMappedInventoryRows(
  rawRows: RawRow[],
  mapping: ColumnMapping
): BulkValidationReport {
  const missingRequiredColumns: string[] = [];
  if (!mapping.brand_name) {
    missingRequiredColumns.push("Brand Name");
  }

  const summary: BulkValidationSummary = {
    totalRows: rawRows.length,
    validCount: 0,
    skippedCount: 0,
    emptyNameCount: 0,
    invalidPriceCount: 0,
    invalidStockCount: 0,
    duplicateCount: 0,
    incorrectTypeCount: 0,
  };

  const issues: RowValidationIssue[] = [];
  const validItems: BulkMedicineItem[] = [];

  if (missingRequiredColumns.length > 0 || rawRows.length === 0) {
    return {
      hasRequiredColumns: missingRequiredColumns.length === 0,
      missingRequiredColumns,
      validItems,
      summary,
      issues,
    };
  }

  // Composite identity map: Brand + Strength + Dosage Form + Pack Size + Manufacturer
  const seenIdentities = new Map<string, number>();

  const getCell = (row: RawRow, field: TargetMedicineField) => {
    const col = mapping[field];
    return col ? row[col] : undefined;
  };

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    const excelRowNum = i + 2;

    const rawName = getCell(row, "brand_name");
    const brandName =
      rawName !== undefined && rawName !== null ? String(rawName).trim() : "";

    if (brandName.length < 2) {
      summary.emptyNameCount++;
      summary.skippedCount++;
      issues.push({
        rowNumber: excelRowNum,
        field: "Brand Name",
        severity: "error",
        message: "Empty or too short medicine name (row will be skipped).",
      });
      continue;
    }

    const genericStr = getCell(row, "generic_name");
    const mfgStr = getCell(row, "manufacturer");
    const strengthStr = getCell(row, "strength");
    const catStr = getCell(row, "category");
    const formStr = getCell(row, "dosage_form");
    const packStr = getCell(row, "pack_size");

    const manufacturer =
      mfgStr !== undefined ? String(mfgStr).trim() || null : null;
    const strength =
      strengthStr !== undefined ? String(strengthStr).trim() || null : null;
    const dosage_form =
      formStr !== undefined ? String(formStr).trim() || null : null;
    const pack_size =
      packStr !== undefined ? String(packStr).trim() || null : null;

    // Task 9.7: Composite Duplicate Detection (different strengths are NOT duplicates)
    const identityFields = {
      brand_name: brandName,
      strength,
      dosage_form,
      pack_size,
      manufacturer,
    };
    const identityKey = buildMedicineIdentityKey(identityFields);
    const firstSeenRow = seenIdentities.get(identityKey);

    if (firstSeenRow !== undefined) {
      summary.duplicateCount++;
      issues.push({
        rowNumber: excelRowNum,
        field: "Duplicate",
        severity: "warning",
        message: `Duplicate medicine "${formatMedicineIdentityLabel(identityFields)}" (matches row ${firstSeenRow}; latest row will be used).`,
      });
    } else {
      seenIdentities.set(identityKey, excelRowNum);
    }

    // Price & data type validation
    const mrpCheck = validateStrictPrice(getCell(row, "mrp"));
    const ptrCheck = validateStrictPrice(getCell(row, "ptr"));
    const ptcCheck = validateStrictPrice(getCell(row, "ptc"));

    let mrpVal: number | null = null;
    if (mrpCheck.valid) {
      mrpVal = mrpCheck.value;
    } else {
      summary.invalidPriceCount++;
      summary.incorrectTypeCount++;
      issues.push({
        rowNumber: excelRowNum,
        field: "MRP",
        severity: "warning",
        message: `Invalid MRP: ${mrpCheck.reason} (will be left blank).`,
      });
    }

    let ptrVal: number | null = null;
    if (ptrCheck.valid) {
      ptrVal = ptrCheck.value;
    } else {
      summary.invalidPriceCount++;
      summary.incorrectTypeCount++;
      issues.push({
        rowNumber: excelRowNum,
        field: "PTR",
        severity: "warning",
        message: `Invalid PTR: ${ptrCheck.reason} (will be left blank).`,
      });
    }

    let ptcVal: number | null = null;
    if (ptcCheck.valid) {
      ptcVal = ptcCheck.value;
    } else {
      summary.invalidPriceCount++;
      summary.incorrectTypeCount++;
      issues.push({
        rowNumber: excelRowNum,
        field: "PTC",
        severity: "warning",
        message: `Invalid PTC: ${ptcCheck.reason} (will be left blank).`,
      });
    }

    // Stock status validation
    const stockCheck = validateStrictStockStatus(getCell(row, "stock"));
    let stockStatus: StockStatus;
    if (stockCheck.valid) {
      stockStatus = stockCheck.status;
    } else {
      stockStatus = stockCheck.fallback;
      summary.invalidStockCount++;
      issues.push({
        rowNumber: excelRowNum,
        field: "Stock Status",
        severity: "warning",
        message: `Invalid stock value: ${stockCheck.reason} (defaulted to ${stockCheck.fallback}).`,
      });
    }

    validItems.push({
      brand_name: brandName,
      generic_name:
        genericStr !== undefined ? String(genericStr).trim() || null : null,
      manufacturer,
      strength,
      category:
        catStr !== undefined && String(catStr).trim()
          ? String(catStr).trim()
          : "Human",
      dosage_form,
      pack_size,
      mrp: mrpVal,
      ptr: ptrVal,
      ptc: ptcVal,
      stock_status: stockStatus,
      requires_prescription: parsePrescriptionCell(
        getCell(row, "requires_prescription")
      ),
    });
  }

  summary.validCount = validItems.length;

  return {
    hasRequiredColumns: true,
    missingRequiredColumns: [],
    validItems,
    summary,
    issues,
  };
}