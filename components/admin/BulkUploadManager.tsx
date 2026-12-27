"use client";

import {
  useMemo,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type DragEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  Download,
  FileSpreadsheet,
  FolderOpen,
  History,
  Info,
  Loader2,
  Pill,
  RefreshCw,
  ShieldCheck,
  Table2,
  X,
} from "lucide-react";
import {
  autoMapColumns,
  createEmptyMapping,
  TARGET_MEDICINE_FIELDS,
  type BillingSoftwarePreset,
  type ColumnMapping,
  type TargetMedicineField,
} from "@/lib/inventory/columnMapping";
import {
  formatFileSize,
  MAX_UPLOAD_ROWS_LIMIT,
  validateMappedInventoryRows,
  validateUploadedFileMeta,
} from "@/lib/inventory/bulkFileValidator";
import {
  processBulkMedicineUploadAction,
  type BulkUploadMode,
  type BulkUploadResult,
} from "@/app/admin/bulk-upload/actions";
import ColumnMappingTable from "@/components/admin/ColumnMappingTable";
import UploadPreviewPanel from "@/components/admin/UploadPreviewPanel";
import UploadWorkflowStepper, {
  type WorkflowStage,
} from "@/components/admin/UploadWorkflowStepper";

type RawRow = Record<string, unknown>;

interface FileErrorState {
  title: string;
  details: string[];
}

interface BulkUploadManagerProps {
  existingIdentityKeys: string[];
}

const SAMPLE_TEMPLATE_COLUMNS: Array<{
  name: string;
  required: boolean;
  note: string;
  example: string;
}> = [
  { name: "Brand Name", required: true, note: "Required", example: "Dolo 650" },
  {
    name: "Generic Name",
    required: false,
    note: "Optional",
    example: "Paracetamol",
  },
  {
    name: "Manufacturer",
    required: false,
    note: "Optional (Required in Hospital Mode)",
    example: "Micro Labs Ltd.",
  },
  { name: "Strength", required: false, note: "Optional", example: "650 mg" },
  {
    name: "Dosage Form",
    required: false,
    note: "Optional",
    example: "Tablet",
  },
  {
    name: "Pack Size",
    required: false,
    note: "Optional",
    example: "Strip of 15 Tablets",
  },
  {
    name: "Category",
    required: false,
    note: "Optional (Default: Human)",
    example: "Human",
  },
  {
    name: "Stock Status",
    required: false,
    note: "Optional (Default: In Stock)",
    example: "In Stock / Low Stock / Out of Stock",
  },
  { name: "MRP", required: false, note: "Optional", example: "33.76" },
  {
    name: "PTR",
    required: false,
    note: "Optional (Hospital Mode)",
    example: "24.50",
  },
  { name: "PTC", required: false, note: "Optional", example: "30.00" },
];

const SOFTWARE_PRESETS: Array<{
  id: BillingSoftwarePreset;
  label: string;
  description: string;
}> = [
  {
    id: "auto",
    label: "Auto-Detect",
    description: "Smart matching for any file",
  },
  { id: "marg", label: "Marg ERP", description: "Marg stock & rate exports" },
  {
    id: "vyapar",
    label: "Vyapar",
    description: "Vyapar item & stock exports",
  },
  {
    id: "other",
    label: "Other Software",
    description: "Manual column mapping",
  },
];

function formatTimestampIST(iso: string | null): string {
  if (!iso) return "Just now";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function BulkUploadManager({
  existingIdentityKeys,
}: BulkUploadManagerProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();

  const [preset, setPreset] = useState<BillingSoftwarePreset>("auto");
  const [importMode, setImportMode] = useState<BulkUploadMode>("merge");

  // File & Drag/Drop state
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<number>(0);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>("");

  // Parsed data & mapping
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<RawRow[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>(() =>
    createEmptyMapping()
  );

  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [fileError, setFileError] = useState<FileErrorState | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [completedResult, setCompletedResult] =
    useState<BulkUploadResult | null>(null);

  const handleDownloadSampleExcel = () => {
    const workbook = XLSX.utils.book_new();

    const sampleSheetRows = [
      [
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
      ],
      [
        "Dolo 650",
        "Paracetamol",
        "Micro Labs Ltd.",
        "650 mg",
        "Tablet",
        "Strip of 15 Tablets",
        "Human",
        "In Stock",
        33.76,
        24.5,
        30.0,
      ],
      [
        "Augmentin 625 Duo",
        "Amoxycillin + Clavulanic Acid",
        "GlaxoSmithKline (GSK)",
        "500 mg + 125 mg",
        "Tablet",
        "Strip of 10 Tablets",
        "Human",
        "Low Stock",
        223.17,
        165.0,
        205.0,
      ],
      [
        "Pan-D Capsule",
        "Pantoprazole + Domperidone",
        "Alkem Laboratories",
        "40 mg + 30 mg",
        "Capsule",
        "Strip of 15 Capsules",
        "Human",
        "Out of Stock",
        199.0,
        145.0,
        185.0,
      ],
    ];

    const inventorySheet = XLSX.utils.aoa_to_sheet(sampleSheetRows);
    inventorySheet["!cols"] = [
      { wch: 22 },
      { wch: 28 },
      { wch: 22 },
      { wch: 18 },
      { wch: 14 },
      { wch: 22 },
      { wch: 14 },
      { wch: 16 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(workbook, inventorySheet, "Medicine_Inventory");

    const guideRows = [
      ["Column Name", "Requirement", "Example Value"],
      ...SAMPLE_TEMPLATE_COLUMNS.map((col) => [
        col.name,
        col.note,
        col.example,
      ]),
    ];
    const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
    guideSheet["!cols"] = [{ wch: 18 }, { wch: 34 }, { wch: 36 }];
    XLSX.utils.book_append_sheet(workbook, guideSheet, "Column_Guide");

    XLSX.writeFile(workbook, "medicine-inventory-template.xlsx");
  };

  // Steps 1 & 2: Select & Read File
  const processSelectedFile = async (file: File) => {
    setImportError(null);
    setCompletedResult(null);
    setFileError(null);
    setFileName(file.name);
    setFileSize(file.size);
    setHeaders([]);
    setRawRows([]);
    setMapping(createEmptyMapping());
    setUploadProgress(15);
    setProgressLabel("Validating file format, size & integrity...");

    const metaCheck = validateUploadedFileMeta(file);
    if (!metaCheck.ok) {
      setUploadProgress(0);
      setProgressLabel("");
      setFileError({
        title: metaCheck.title ?? "File Validation Failed",
        details: metaCheck.details ?? [
          "Please upload a valid .csv or .xlsx file.",
        ],
      });
      return;
    }

    setIsParsing(true);
    try {
      setUploadProgress(40);
      setProgressLabel("Reading spreadsheet data...");

      const buffer = await file.arrayBuffer();
      setUploadProgress(70);
      setProgressLabel("Parsing rows & auto-mapping columns...");

      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];

      if (!firstSheetName) {
        setUploadProgress(0);
        setProgressLabel("");
        setFileError({
          title: "Validation Failed — Empty Workbook",
          details: [
            "The uploaded file does not contain any readable sheets.",
          ],
        });
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json<RawRow>(sheet, {
        defval: "",
        raw: false,
      });

      if (rows.length === 0) {
        setUploadProgress(0);
        setProgressLabel("");
        setFileError({
          title: "Validation Failed — Empty File (0 Data Rows)",
          details: [
            "No medicine rows were found. Ensure headers are in row 1 and data starts from row 2.",
          ],
        });
        return;
      }

      if (rows.length > MAX_UPLOAD_ROWS_LIMIT) {
        setUploadProgress(0);
        setProgressLabel("");
        setFileError({
          title: "Validation Failed — Row Limit Exceeded",
          details: [
            `Detected ${rows.length.toLocaleString()} rows, which exceeds the ${MAX_UPLOAD_ROWS_LIMIT.toLocaleString()} rows per upload limit.`,
            "Please split your export into smaller batches.",
          ],
        });
        return;
      }

      const detectedHeaders = Object.keys(rows[0]).filter(
        (key) => key.trim().length > 0 && !key.startsWith("__EMPTY")
      );

      if (detectedHeaders.length === 0) {
        setUploadProgress(0);
        setProgressLabel("");
        setFileError({
          title: "Validation Failed — Missing Column Headers",
          details: [
            "Could not detect column headers in the first row of your file.",
          ],
        });
        return;
      }

      const autoMapped = autoMapColumns(detectedHeaders, preset);
      setHeaders(detectedHeaders);
      setRawRows(rows);
      setMapping(autoMapped);
      setUploadProgress(100);
      setProgressLabel("File read successfully — review column mapping below");
    } catch {
      setUploadProgress(0);
      setProgressLabel("");
      setFileError({
        title: "Validation Failed — Unreadable or Corrupted File",
        details: [
          "Unable to parse this file. Please ensure it is a valid, uncorrupted .csv or .xlsx export.",
        ],
      });
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    void processSelectedFile(file);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isParsing && !isPending) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (isParsing || isPending) return;
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      void processSelectedFile(droppedFile);
    }
  };

  const handlePresetChange = (nextPreset: BillingSoftwarePreset) => {
    setPreset(nextPreset);
    if (headers.length > 0) {
      setMapping(autoMapColumns(headers, nextPreset));
    }
  };

  const handleAssignHeader = (
    excelHeader: string,
    targetField: TargetMedicineField | ""
  ) => {
    setMapping((prev) => {
      const next: ColumnMapping = { ...prev };
      for (const field of TARGET_MEDICINE_FIELDS) {
        if (next[field.key] === excelHeader) {
          next[field.key] = "";
        }
      }
      if (targetField) {
        next[targetField] = excelHeader;
      }
      return next;
    });
  };

  // Steps 4 & 5: Validate Data & Detect Duplicates
  const validationReport = useMemo(
    () => validateMappedInventoryRows(rawRows, mapping),
    [rawRows, mapping]
  );

  // Derive active stage for the visual 1–12 Workflow Stepper
  const currentStage: WorkflowStage = useMemo(() => {
    if (completedResult?.ok) return "done";
    if (isPending) return "saving";
    if (headers.length === 0) return "select";
    if (!validationReport.hasRequiredColumns) return "map";
    if (validationReport.validItems.length === 0) return "validate";
    return "preview";
  }, [
    completedResult,
    isPending,
    headers.length,
    validationReport.hasRequiredColumns,
    validationReport.validItems.length,
  ]);

  const handleReset = () => {
    setFileName("");
    setFileSize(0);
    setUploadProgress(0);
    setProgressLabel("");
    setHeaders([]);
    setRawRows([]);
    setMapping(createEmptyMapping());
    setFileError(null);
    setImportError(null);
    setCompletedResult(null);
  };

  // Steps 9–12: Save to DB, Update Stock Timestamp, Save Upload History & Show Success
  const handleImport = (confirmedReplace: boolean) => {
    setImportError(null);
    setCompletedResult(null);

    if (!validationReport.hasRequiredColumns) {
      setImportError(
        `Missing required column(s): ${validationReport.missingRequiredColumns.join(", ")}.`
      );
      return;
    }

    if (validationReport.validItems.length === 0) {
      setImportError("No valid medicine rows found to import.");
      return;
    }

    setUploadProgress(50);
    setProgressLabel(
      importMode === "replace"
        ? `Replacing inventory, updating timestamp & logging history...`
        : `Merging inventory, updating timestamp & logging history...`
    );

    startTransition(async () => {
      const result = await processBulkMedicineUploadAction({
        fileName: fileName || "inventory-upload",
        softwareSource: preset,
        mode: importMode,
        confirmedByOwner: true,
        confirmedReplace,
        items: validationReport.validItems,
      });

      if (!result.ok) {
        setUploadProgress(0);
        setProgressLabel("");
        setImportError(result.message);
        return;
      }

      setUploadProgress(100);
      setProgressLabel("Workflow complete!");
      setCompletedResult(result);
      router.refresh();
    });
  };

  const totalIssues = validationReport.issues.length;
  const displayedIssues = validationReport.issues.slice(0, 20);

  return (
    <div className="space-y-6">
      {/* Task 9.10: Visual 1–12 Upload Workflow Stepper */}
      <UploadWorkflowStepper currentStage={currentStage} />

      {/* Step 12: Dedicated Workflow Completion Success Card */}
      {completedResult?.ok && (
        <section
          role="status"
          className="rounded-2xl border border-emerald-300 bg-emerald-50/80 p-5 shadow-2xs sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-emerald-950">
                  Stock Upload Completed Successfully!
                </h2>
                <p className="mt-1 text-xs font-medium text-emerald-900 sm:text-sm">
                  {completedResult.message}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Upload Another File</span>
            </button>
          </div>

          {/* Verified Execution Steps (Steps 9, 10, 11) */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs">
              <Database className="h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold text-slate-900">Saved to Database</p>
                <p className="text-slate-600">
                  {completedResult.mode === "replace"
                    ? `${completedResult.insertedCount} imported (${completedResult.replacedCount} replaced)`
                    : `${completedResult.insertedCount} added, ${completedResult.updatedCount} updated`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs">
              <Clock className="h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold text-slate-900">
                  Stock Timestamp Updated
                </p>
                <p className="text-slate-600">
                  {formatTimestampIST(completedResult.stockUpdatedAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs">
              <History className="h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold text-slate-900">Upload History</p>
                <p className="text-slate-600">
                  {completedResult.historySaved
                    ? "Logged to upload history"
                    : "Completed (history log skipped)"}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/medicines"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <Pill className="h-3.5 w-3.5" />
              <span>View Updated Inventory</span>
            </Link>
            <Link
              href="/admin/upload-history"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <History className="h-3.5 w-3.5" />
              <span>View Upload History</span>
            </Link>
          </div>
        </section>
      )}

{/* Failed Upload Protection Banner (Task 9.11) */}
      {importError && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-300 bg-rose-50/90 p-5 text-rose-950 shadow-2xs"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-rose-950 sm:text-base">
                Upload Failed — Transaction Safely Rolled Back
              </h3>
              <p className="mt-1 text-xs font-medium text-rose-800 sm:text-sm">
                {importError}
              </p>

              <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-rose-900 sm:grid-cols-3">
                <li className="rounded-xl border border-rose-200 bg-white/80 px-3 py-2 font-semibold">
                  ✓ Existing stock is completely safe
                </li>
                <li className="rounded-xl border border-rose-200 bg-white/80 px-3 py-2 font-semibold">
                  ✓ No partial replacement occurred
                </li>
                <li className="rounded-xl border border-rose-200 bg-white/80 px-3 py-2 font-semibold">
                  ✓ Last updated date was not changed
                </li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Sample Excel Template & Required/Optional Column Guide */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Sample Excel Template &amp; Column Guide
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Download our ready-to-use Excel (.xlsx) template with all 11
                standard columns and example rows.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadSampleExcel}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 sm:text-sm"
          >
            <Download className="h-4 w-4" />
            <span>Download Sample Template</span>
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-600">
            <Info className="h-3.5 w-3.5 text-emerald-600" />
            <span>
              <span className="text-rose-600">Required</span> columns must be
              filled. <span className="text-slate-700">Optional</span> columns
              can be left blank if not available in your billing software.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {SAMPLE_TEMPLATE_COLUMNS.map((col) => (
              <div
                key={col.name}
                className={`rounded-xl border px-3 py-2 text-xs ${
                  col.required
                    ? "border-rose-200 bg-rose-50/50"
                    : "border-slate-200/80 bg-slate-50/60"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-bold text-slate-900">{col.name}</span>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      col.required
                        ? "bg-rose-100 text-rose-700"
                        : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    {col.required ? "Required" : "Optional"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                  e.g., {col.example}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Steps 1 & 2: Select & Read CSV / Excel File */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            Steps 1–2: Select &amp; Read CSV / Excel File
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Drag &amp; drop or browse your .csv / .xlsx inventory export from
            Marg, Vyapar, or any billing software.
          </p>
        </div>

        {/* Billing Software Preset Selector */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {SOFTWARE_PRESETS.map((item) => {
            const active = preset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={isPending}
                onClick={() => handlePresetChange(item.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/20"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <p
                  className={`text-xs font-bold ${
                    active ? "text-emerald-800" : "text-slate-900"
                  }`}
                >
                  {item.label}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={isParsing || isPending}
          onChange={handleFileChange}
          className="sr-only"
        />

        {/* Drag & Drop Area */}
        <div
          onDragOver={handleDragOver}
          onDragEnter={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
            isDragging
              ? "border-emerald-500 bg-emerald-50 ring-4 ring-emerald-500/15"
              : isParsing || isPending
                ? "border-slate-200 bg-slate-50 opacity-75"
                : "border-slate-300 bg-slate-50/60 hover:border-emerald-400 hover:bg-emerald-50/30"
          }`}
        >
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-2xl transition ${
              isDragging
                ? "bg-emerald-600 text-white"
                : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
            }`}
          >
            {isParsing ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-6 w-6" />
            )}
          </div>

          <p className="mt-3 text-sm font-bold text-slate-900">
            {isDragging
              ? "Drop your inventory file here"
              : "Drag and drop your inventory file here"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            or click the button below to select a file from your device
          </p>

          <button
            type="button"
            disabled={isParsing || isPending}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            <FolderOpen className="h-4 w-4" />
            <span>{fileName ? "Browse Another File" : "Browse File"}</span>
          </button>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-slate-500">
            <span className="rounded-full bg-white px-2.5 py-0.5 ring-1 ring-slate-200">
              Supported: .CSV, .XLSX
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 ring-1 ring-slate-200">
              Max Size: 10 MB
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 ring-1 ring-slate-200">
              Up to 5,000 Rows
            </span>
          </div>
        </div>

        {/* Selected File Info + Upload Progress Bar */}
        {fileName && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 ring-1 ring-slate-200">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                    {fileName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Size: {formatFileSize(fileSize)}
                    {rawRows.length > 0 &&
                      ` • ${rawRows.length.toLocaleString()} rows detected`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isParsing || isPending}
                onClick={handleReset}
                aria-label="Remove selected file"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            </div>

            {(uploadProgress > 0 || isParsing || isPending) && (
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-slate-600">
                    {progressLabel || "Processing..."}
                  </span>
                  <span className="text-emerald-700">{uploadProgress}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={uploadProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2 w-full overflow-hidden rounded-full bg-slate-200"
                >
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* File-level Error Panel */}
        {fileError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-950 sm:text-sm"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div className="space-y-1">
                <p className="font-bold">{fileError.title}</p>
                <ul className="space-y-0.5 text-xs opacity-90">
                  {fileError.details.map((line, i) => (
                    <li key={i}>• {line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Step 3: Map Columns (Exact workflow sequence before Validation) */}
      {headers.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Table2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  Step 3: Map Excel Columns to System Columns
                </h2>
                <p className="text-xs text-slate-500">
                  Match columns from{" "}
                  <span className="font-semibold text-slate-700">
                    {fileName}
                  </span>{" "}
                  to your medicine inventory fields.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Choose Another File</span>
            </button>
          </div>

          <div className="mt-4">
            <ColumnMappingTable
              headers={headers}
              rawRows={rawRows}
              mapping={mapping}
              disabled={isPending}
              onAssignHeader={handleAssignHeader}
              onAutoMap={() => setMapping(autoMapColumns(headers, preset))}
              onClearAll={() => setMapping(createEmptyMapping())}
            />
          </div>
        </section>
      )}

      {/* Steps 4 & 5: Validate Data & Detect Duplicates */}
      {headers.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  !validationReport.hasRequiredColumns
                    ? "bg-rose-50 text-rose-600"
                    : totalIssues > 0
                      ? "bg-amber-50 text-amber-700"
                      : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {!validationReport.hasRequiredColumns ? (
                  <AlertCircle className="h-4 w-4" />
                ) : totalIssues > 0 ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  Steps 4–5: Data Validation &amp; Duplicate Detection
                </h2>
                <p className="text-xs text-slate-500">
                  {!validationReport.hasRequiredColumns
                    ? "Required column missing — please map Brand Name in Step 3 above."
                    : totalIssues === 0
                      ? "All rows passed validation with zero errors or duplicate conflicts."
                      : `Detected ${totalIssues} validation ${
                          totalIssues === 1 ? "issue" : "issues"
                        } across ${validationReport.summary.totalRows} rows.`}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-slate-500">
                Valid Rows
              </p>
              <p className="mt-0.5 text-lg font-bold text-emerald-700">
                {validationReport.summary.validCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-slate-500">
                Empty Names
              </p>
              <p
                className={`mt-0.5 text-lg font-bold ${
                  validationReport.summary.emptyNameCount > 0
                    ? "text-rose-600"
                    : "text-slate-800"
                }`}
              >
                {validationReport.summary.emptyNameCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-slate-500">
                Invalid Prices
              </p>
              <p
                className={`mt-0.5 text-lg font-bold ${
                  validationReport.summary.invalidPriceCount > 0
                    ? "text-amber-700"
                    : "text-slate-800"
                }`}
              >
                {validationReport.summary.invalidPriceCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-slate-500">
                Invalid Stock
              </p>
              <p
                className={`mt-0.5 text-lg font-bold ${
                  validationReport.summary.invalidStockCount > 0
                    ? "text-amber-700"
                    : "text-slate-800"
                }`}
              >
                {validationReport.summary.invalidStockCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-slate-500">
                Duplicates
              </p>
              <p
                className={`mt-0.5 text-lg font-bold ${
                  validationReport.summary.duplicateCount > 0
                    ? "text-amber-700"
                    : "text-slate-800"
                }`}
              >
                {validationReport.summary.duplicateCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-slate-500">
                Type Errors
              </p>
              <p
                className={`mt-0.5 text-lg font-bold ${
                  validationReport.summary.incorrectTypeCount > 0
                    ? "text-amber-700"
                    : "text-slate-800"
                }`}
              >
                {validationReport.summary.incorrectTypeCount}
              </p>
            </div>
          </div>

          {displayedIssues.length > 0 && (
            <div className="mt-4 max-h-52 overflow-y-auto rounded-xl border border-amber-200/80 bg-amber-50/40 p-3">
              <p className="mb-2 text-xs font-bold text-amber-900">
                Row-Level Validation Details (Showing {displayedIssues.length}{" "}
                of {totalIssues}):
              </p>
              <ul className="space-y-1.5 text-xs">
                {displayedIssues.map((issue, idx) => (
                  <li
                    key={`${issue.rowNumber}-${issue.field}-${idx}`}
                    className="flex items-start gap-2 text-slate-700"
                  >
                    <span
                      className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        issue.severity === "error"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      Row {issue.rowNumber}
                    </span>
                    <span>
                      <strong className="text-slate-900">{issue.field}:</strong>{" "}
                      {issue.message}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Steps 6–8: Upload Preview, Select Replace/Merge & Owner Confirmation */}
      {headers.length > 0 && (
        <UploadPreviewPanel
          validationReport={validationReport}
          existingIdentityKeys={existingIdentityKeys}
          importMode={importMode}
          isPending={isPending}
          onImportModeChange={setImportMode}
          onConfirmImport={handleImport}
        />
      )}
    </div>
  );
}