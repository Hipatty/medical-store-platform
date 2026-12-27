"use client";

import { useState } from "react";
import { Check, Download, FileSpreadsheet } from "lucide-react";
import {
  exportMedicinesToCsv,
  exportMedicinesToExcel,
  type ExportableMedicine,
} from "@/lib/inventory/stockExport";

interface StockExportButtonsProps {
  storeSlug: string;
  allMedicines: ExportableMedicine[];
  filteredMedicines: ExportableMedicine[];
  hasActiveFilters: boolean;
}

export default function StockExportButtons({
  storeSlug,
  allMedicines,
  filteredMedicines,
  hasActiveFilters,
}: StockExportButtonsProps) {
  const [exportScope, setExportScope] = useState<"all" | "filtered">("all");
  const [exportedType, setExportedType] = useState<"csv" | "xlsx" | null>(null);

  const useFiltered = hasActiveFilters && exportScope === "filtered";
  const targetList = useFiltered ? filteredMedicines : allMedicines;
  const isDisabled = targetList.length === 0;

  const triggerExport = (format: "csv" | "xlsx") => {
    if (isDisabled) return;

    if (format === "csv") {
      exportMedicinesToCsv(targetList, {
        storeSlug,
        isFiltered: useFiltered,
      });
    } else {
      exportMedicinesToExcel(targetList, {
        storeSlug,
        isFiltered: useFiltered,
      });
    }

    setExportedType(format);
    setTimeout(() => {
      setExportedType((prev) => (prev === format ? null : prev));
    }, 2000);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {hasActiveFilters && (
        <select
          aria-label="Choose export scope"
          value={exportScope}
          onChange={(e) =>
            setExportScope(e.target.value as "all" | "filtered")
          }
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
        >
          <option value="all">Export All ({allMedicines.length})</option>
          <option value="filtered">
            Export Filtered ({filteredMedicines.length})
          </option>
        </select>
      )}

      <button
        type="button"
        disabled={isDisabled}
        onClick={() => triggerExport("csv")}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-50/60 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {exportedType === "csv" ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-emerald-700">CSV Downloaded</span>
          </>
        ) : (
          <>
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </>
        )}
      </button>

      <button
        type="button"
        disabled={isDisabled}
        onClick={() => triggerExport("xlsx")}
        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 shadow-2xs transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {exportedType === "xlsx" ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-700" />
            <span>Excel Downloaded</span>
          </>
        ) : (
          <>
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </>
        )}
      </button>
    </div>
  );
}