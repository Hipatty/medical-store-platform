import * as XLSX from "xlsx";

export interface ExportableMedicine {
  brand_name: string;
  generic_name?: string | null;
  manufacturer?: string | null;
  strength?: string | null;
  dosage_form?: string | null;
  pack_size?: string | null;
  category?: string | null;
  stock_status: string;
  mrp?: number | null;
  ptr?: number | null;
  ptc?: number | null;
  requires_prescription?: boolean;
}

const EXPORT_HEADERS = [
  "Brand Name",
  "Generic Name",
  "Manufacturer",
  "Strength",
  "Dosage Form",
  "Pack Size",
  "Category",
  "Stock Status",
  "MRP",
  "PTR",
  "PTC",
  "Prescription Required",
] as const;

function buildExportFileBaseName(storeSlug: string, isFiltered: boolean): string {
  const safeSlug = (storeSlug || "medical-store")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const dateStamp = new Date().toISOString().slice(0, 10);
  const suffix = isFiltered ? "-filtered" : "";
  return `${safeSlug || "medical-store"}-stock${suffix}-${dateStamp}`;
}

function toExportRow(med: ExportableMedicine): Array<string | number> {
  return [
    med.brand_name ?? "",
    med.generic_name ?? "",
    med.manufacturer ?? "",
    med.strength ?? "",
    med.dosage_form ?? "",
    med.pack_size ?? "",
    med.category ?? "Human",
    med.stock_status ?? "In Stock",
    med.mrp !== null && med.mrp !== undefined ? Number(med.mrp) : "",
    med.ptr !== null && med.ptr !== undefined ? Number(med.ptr) : "",
    med.ptc !== null && med.ptc !== undefined ? Number(med.ptc) : "",
    med.requires_prescription ? "Yes" : "No",
  ];
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports current medicine inventory as a UTF-8 .csv file.
 */
export function exportMedicinesToCsv(
  medicines: ExportableMedicine[],
  options: { storeSlug: string; isFiltered?: boolean }
): void {
  const lines: string[] = [
    EXPORT_HEADERS.map(escapeCsvCell).join(","),
    ...medicines.map((med) => toExportRow(med).map(escapeCsvCell).join(",")),
  ];

  // UTF-8 BOM ensures Excel opens special characters properly
  const csvContent = `\uFEFF${lines.join("\r\n")}`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${buildExportFileBaseName(
    options.storeSlug,
    Boolean(options.isFiltered)
  )}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports current medicine inventory as a formatted .xlsx Excel workbook.
 */
export function exportMedicinesToExcel(
  medicines: ExportableMedicine[],
  options: { storeSlug: string; isFiltered?: boolean }
): void {
  const workbook = XLSX.utils.book_new();
  const sheetData: Array<Array<string | number>> = [
    [...EXPORT_HEADERS],
    ...medicines.map(toExportRow),
  ];

  const sheet = XLSX.utils.aoa_to_sheet(sheetData);
  sheet["!cols"] = [
    { wch: 24 }, // Brand Name
    { wch: 28 }, // Generic Name
    { wch: 22 }, // Manufacturer
    { wch: 16 }, // Strength
    { wch: 16 }, // Dosage Form
    { wch: 20 }, // Pack Size
    { wch: 16 }, // Category
    { wch: 14 }, // Stock Status
    { wch: 10 }, // MRP
    { wch: 10 }, // PTR
    { wch: 10 }, // PTC
    { wch: 20 }, // Prescription Required
  ];

  XLSX.utils.book_append_sheet(workbook, sheet, "Medicine_Inventory");

  const filename = `${buildExportFileBaseName(
    options.storeSlug,
    Boolean(options.isFiltered)
  )}.xlsx`;
  XLSX.writeFile(workbook, filename);
}