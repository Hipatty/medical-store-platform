"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  TARGET_MEDICINE_FIELDS,
  type ColumnMapping,
  type TargetMedicineField,
} from "@/lib/inventory/columnMapping";

type RawRow = Record<string, unknown>;

interface ColumnMappingTableProps {
  headers: string[];
  rawRows: RawRow[];
  mapping: ColumnMapping;
  disabled?: boolean;
  onAssignHeader: (
    excelHeader: string,
    targetField: TargetMedicineField | ""
  ) => void;
  onAutoMap: () => void;
  onClearAll: () => void;
}

export default function ColumnMappingTable({
  headers,
  rawRows,
  mapping,
  disabled = false,
  onAssignHeader,
  onAutoMap,
  onClearAll,
}: ColumnMappingTableProps) {
  // Reverse lookup: Excel Header -> System Field
  const headerToSystemField = new Map<string, TargetMedicineField>();
  for (const field of TARGET_MEDICINE_FIELDS) {
    const mappedHeader = mapping[field.key];
    if (mappedHeader) {
      headerToSystemField.set(mappedHeader, field.key);
    }
  }

  const mappedCount = headerToSystemField.size;
  const isBrandMapped = Boolean(mapping.brand_name);

  return (
    <div className="space-y-4">
      {/* Status & Quick Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {isBrandMapped ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Brand Name Mapped ({mapping.brand_name})</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 font-bold text-rose-700 ring-1 ring-inset ring-rose-600/20">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Required: Map a column to Brand Name</span>
            </span>
          )}

          <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-600 ring-1 ring-slate-200">
            {mappedCount} of {headers.length} Excel columns mapped
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={onAutoMap}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Auto-Map</span>
          </button>

          <button
            type="button"
            disabled={disabled || mappedCount === 0}
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Excel Column -> System Column Mapping Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50 font-bold text-slate-600">
            <tr>
              <th className="px-4 py-3">Excel Column (From Your File)</th>
              <th className="px-4 py-3">Sample Data</th>
              <th className="w-8 px-1 py-3 text-center" aria-hidden="true" />
              <th className="px-4 py-3">System Column (Platform Field)</th>
              <th className="w-12 px-3 py-3 text-right">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 bg-white">
            {headers.map((header) => {
              const assignedField = headerToSystemField.get(header) ?? "";
              const isMapped = Boolean(assignedField);

              const sample1 =
                rawRows[0] !== undefined
                  ? String(rawRows[0][header] ?? "").trim()
                  : "";
              const sample2 =
                rawRows[1] !== undefined
                  ? String(rawRows[1][header] ?? "").trim()
                  : "";

              return (
                <tr
                  key={header}
                  className={isMapped ? "bg-emerald-50/20" : "bg-white"}
                >
                  {/* Excel Column Name */}
                  <td className="px-4 py-3 align-middle">
                    <span className="font-bold text-slate-900">{header}</span>
                  </td>

                  {/* Live Sample Values from Row 1 & Row 2 */}
                  <td className="max-w-[220px] px-4 py-3 align-middle text-slate-500">
                    <p className="truncate font-medium text-slate-700">
                      {sample1 || "—"}
                    </p>
                    {sample2 && (
                      <p className="truncate text-[11px] text-slate-400">
                        {sample2}
                      </p>
                    )}
                  </td>

                  {/* Arrow */}
                  <td className="px-1 py-3 text-center align-middle">
                    <ArrowRight
                      className={`mx-auto h-4 w-4 ${
                        isMapped ? "text-emerald-600" : "text-slate-300"
                      }`}
                    />
                  </td>

                  {/* System Column Dropdown */}
                  <td className="min-w-[220px] px-4 py-3 align-middle">
                    <select
                      aria-label={`Map Excel column ${header} to system column`}
                      disabled={disabled}
                      value={assignedField}
                      onChange={(e) =>
                        onAssignHeader(
                          header,
                          e.target.value as TargetMedicineField | ""
                        )
                      }
                      className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold transition focus:border-emerald-500 focus:outline-none disabled:opacity-60 ${
                        isMapped
                          ? "border-emerald-300 bg-white text-emerald-900"
                          : "border-slate-200 bg-slate-50 text-slate-600"
                      }`}
                    >
                      <option value="">-- Ignore / Skip Column --</option>
                      {TARGET_MEDICINE_FIELDS.map((field) => {
                        const alreadyUsedBy = mapping[field.key];
                        const usedElsewhere =
                          Boolean(alreadyUsedBy) && alreadyUsedBy !== header;

                        return (
                          <option key={field.key} value={field.key}>
                            {field.label}
                            {field.required ? " *" : ""}
                            {usedElsewhere
                              ? ` (currently: ${alreadyUsedBy})`
                              : ""}
                          </option>
                        );
                      })}
                    </select>
                  </td>

                  {/* Quick Unmap Button */}
                  <td className="px-3 py-3 text-right align-middle">
                    {isMapped && (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onAssignHeader(header, "")}
                        title={`Unmap ${header}`}
                        aria-label={`Unmap ${header}`}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}