"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Layers,
  Loader2,
  PlusCircle,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  BulkMedicineItem,
  BulkUploadMode,
} from "@/app/admin/bulk-upload/actions";
import type { BulkValidationReport } from "@/lib/inventory/bulkFileValidator";
import { buildMedicineIdentityKey } from "@/lib/inventory/medicineIdentity";

interface UploadPreviewPanelProps {
  validationReport: BulkValidationReport;
  existingIdentityKeys: string[];
  importMode: BulkUploadMode;
  isPending: boolean;
  onImportModeChange: (mode: BulkUploadMode) => void;
  onConfirmImport: (confirmedReplace: boolean) => void;
}

interface PreviewEntry {
  item: BulkMedicineItem;
  action: "new" | "update";
}

export default function UploadPreviewPanel({
  validationReport,
  existingIdentityKeys,
  importMode,
  isPending,
  onImportModeChange,
  onConfirmImport,
}: UploadPreviewPanelProps) {
  const [previewFilter, setPreviewFilter] = useState<"all" | "new" | "update">(
    "all"
  );
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [replaceConfirmedCheck, setReplaceConfirmedCheck] =
    useState<boolean>(false);

  const existingStockCount = existingIdentityKeys.length;
  const isReplaceMode = importMode === "replace";

  const { entries, newCount, updateCount } = useMemo(() => {
    const existingSet = new Set(existingIdentityKeys);
    const uniqueByKey = new Map<string, BulkMedicineItem>();

    for (const item of validationReport.validItems) {
      const key = buildMedicineIdentityKey({
        brand_name: item.brand_name,
        strength: item.strength,
        dosage_form: item.dosage_form,
        pack_size: item.pack_size,
        manufacturer: item.manufacturer,
      });
      uniqueByKey.set(key, item);
    }

    const list: PreviewEntry[] = [];
    let added = 0;
    let updated = 0;

    for (const [key, item] of uniqueByKey.entries()) {
      const willUpdate = importMode === "merge" && existingSet.has(key);
      if (willUpdate) {
        updated++;
        list.push({ item, action: "update" });
      } else {
        added++;
        list.push({ item, action: "new" });
      }
    }

    return {
      entries: list,
      newCount: added,
      updateCount: updated,
    };
  }, [validationReport.validItems, existingIdentityKeys, importMode]);

  const filteredEntries = useMemo(() => {
    if (previewFilter === "all") return entries;
    return entries.filter((entry) => entry.action === previewFilter);
  }, [entries, previewFilter]);

  const displayedRows = filteredEntries.slice(0, 15);
  const { totalRows, validCount, skippedCount, duplicateCount } =
    validationReport.summary;

  const handleModeSwitch = (mode: BulkUploadMode) => {
    onImportModeChange(mode);
    setPreviewFilter("all");
    setShowConfirmModal(false);
    setReplaceConfirmedCheck(false);
  };

  const handleRequestConfirmation = () => {
    setReplaceConfirmedCheck(false);
    setShowConfirmModal(true);
  };

  const handleFinalConfirm = () => {
    if (isReplaceMode && !replaceConfirmedCheck) return;
    setShowConfirmModal(false);
    setReplaceConfirmedCheck(false);
    onConfirmImport(isReplaceMode);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Database className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Steps 6–8: Preview, Select Mode &amp; Owner Confirmation
            </h2>
            <p className="text-xs text-slate-500">
              Review exact database impact, choose Merge or Replace, and confirm
              to update your live inventory.
            </p>
          </div>
        </div>
      </div>

      {/* Step 7: Upload Mode Selector (Option A vs Option B) */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Option B: Merge / Update Stock */}
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleModeSwitch("merge")}
          className={`flex items-start gap-3 rounded-xl border p-4 text-left transition disabled:opacity-60 ${
            !isReplaceMode
              ? "border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20"
              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
          }`}
        >
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              !isReplaceMode
                ? "bg-emerald-600 text-white"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <Layers className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-900 sm:text-sm">
                Option B: Merge / Update Stock
              </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                Recommended
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Updates matching medicines in your existing inventory and adds new
              medicines without deleting other stock.
            </p>
          </div>
        </button>

        {/* Option A: Replace Existing Stock */}
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleModeSwitch("replace")}
          className={`flex items-start gap-3 rounded-xl border p-4 text-left transition disabled:opacity-60 ${
            isReplaceMode
              ? "border-rose-500 bg-rose-50/60 ring-2 ring-rose-500/20"
              : "border-slate-200 bg-white hover:border-rose-200 hover:bg-rose-50/30"
          }`}
        >
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isReplaceMode
                ? "bg-rose-600 text-white"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <Trash2 className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-900 sm:text-sm">
                Option A: Replace Existing Stock
              </span>
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                Confirmation Required
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Removes all{" "}
              <strong className="text-slate-900">
                {existingStockCount.toLocaleString()}
              </strong>{" "}
              existing medicines and replaces them completely with this upload.
            </p>
          </div>
        </button>
      </div>

      {/* Replace Mode Warning Banner */}
      {isReplaceMode && (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-xs text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p className="leading-relaxed">
            <strong>Replace Mode Active:</strong> All{" "}
            <strong>{existingStockCount.toLocaleString()}</strong> currently
            listed medicines will be deleted and replaced by the{" "}
            <strong>{entries.length.toLocaleString()}</strong> unique medicines
            in this file.
          </p>
        </div>
      )}

      {/* Step 6: 6-Card Preview Summary */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
          <p className="text-[11px] font-semibold text-slate-500">
            Total Records
          </p>
          <p className="mt-0.5 text-xl font-bold text-slate-900">
            {totalRows.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-3.5 py-3">
          <p className="text-[11px] font-semibold text-slate-500">
            Valid Records
          </p>
          <p className="mt-0.5 text-xl font-bold text-emerald-700">
            {validCount.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 px-3.5 py-3">
          <p className="text-[11px] font-semibold text-slate-500">
            Invalid Records
          </p>
          <p
            className={`mt-0.5 text-xl font-bold ${
              skippedCount > 0 ? "text-rose-700" : "text-slate-700"
            }`}
          >
            {skippedCount.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 px-3.5 py-3">
          <p className="text-[11px] font-semibold text-slate-500">
            Duplicate Records
          </p>
          <p
            className={`mt-0.5 text-xl font-bold ${
              duplicateCount > 0 ? "text-amber-800" : "text-slate-700"
            }`}
          >
            {duplicateCount.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-300/80 bg-emerald-50/70 px-3.5 py-3">
          <p className="text-[11px] font-semibold text-emerald-800">
            New Medicines
          </p>
          <p className="mt-0.5 text-xl font-bold text-emerald-800">
            +{newCount.toLocaleString()}
          </p>
        </div>

        {isReplaceMode ? (
          <div className="rounded-xl border border-rose-300/80 bg-rose-50/70 px-3.5 py-3">
            <p className="text-[11px] font-semibold text-rose-900">
              Old Stock Removed
            </p>
            <p className="mt-0.5 text-xl font-bold text-rose-700">
              -{existingStockCount.toLocaleString()}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-sky-200/90 bg-sky-50/60 px-3.5 py-3">
            <p className="text-[11px] font-semibold text-sky-900">
              To Be Updated
            </p>
            <p className="mt-0.5 text-xl font-bold text-sky-800">
              {updateCount.toLocaleString()}
            </p>
          </div>
        )}
      </div>

      {/* Preview Filter Tabs */}
      {entries.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setPreviewFilter("all")}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                previewFilter === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All ({entries.length})
            </button>
            {!isReplaceMode && (
              <>
                <button
                  type="button"
                  onClick={() => setPreviewFilter("new")}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold transition ${
                    previewFilter === "new"
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>New Medicines ({newCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewFilter("update")}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold transition ${
                    previewFilter === "update"
                      ? "bg-sky-600 text-white"
                      : "bg-sky-50 text-sky-800 hover:bg-sky-100"
                  }`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Existing to Update ({updateCount})</span>
                </button>
              </>
            )}
          </div>

          <p className="text-xs text-slate-500">
            Showing {displayedRows.length} of {filteredEntries.length} unique
            records
          </p>
        </div>
      )}

      {/* Preview Data Table */}
      {displayedRows.length > 0 ? (
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2.5">Action</th>
                <th className="px-3 py-2.5">Brand Name</th>
                <th className="px-3 py-2.5">Generic Name</th>
                <th className="px-3 py-2.5">Strength</th>
                <th className="px-3 py-2.5">Manufacturer</th>
                <th className="px-3 py-2.5">MRP</th>
                <th className="px-3 py-2.5">PTC</th>
                <th className="px-3 py-2.5">Stock Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
              {displayedRows.map(({ item, action }, idx) => (
                <tr key={`${item.brand_name}-${idx}`}>
                  <td className="px-3 py-2.5">
                    {isReplaceMode ? (
                      <span className="inline-flex rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-inset ring-rose-600/20">
                        Replace
                      </span>
                    ) : action === "new" ? (
                      <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        New
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 ring-1 ring-inset ring-sky-600/20">
                        Update
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-semibold text-slate-900">
                    {item.brand_name}
                  </td>
                  <td className="px-3 py-2.5">{item.generic_name ?? "—"}</td>
                  <td className="px-3 py-2.5">{item.strength ?? "—"}</td>
                  <td className="px-3 py-2.5">{item.manufacturer ?? "—"}</td>
                  <td className="px-3 py-2.5">
                    {item.mrp !== null ? `₹${item.mrp.toFixed(2)}` : "—"}
                  </td>
                  <td className="px-3 py-2.5">
                    {item.ptc !== null ? `₹${item.ptc.toFixed(2)}` : "—"}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        item.stock_status === "In Stock"
                          ? "bg-emerald-50 text-emerald-700"
                          : item.stock_status === "Out of Stock"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {item.stock_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-4 text-center text-xs font-medium text-slate-600">
          {!validationReport.hasRequiredColumns
            ? "Map the required Brand Name column in Step 3 above to generate the upload preview."
            : "No records match the selected preview filter."}
        </p>
      )}

      {/* Action Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-500">
          {entries.length > 0
            ? isReplaceMode
              ? `Replace Mode: ${existingStockCount} existing medicines will be removed and replaced with ${entries.length} uploaded medicines.`
              : `Merge Mode: ${newCount} new medicines will be added and ${updateCount} existing medicines will be updated.`
            : "Fix mapping or upload a valid file to enable import."}
        </p>

        <button
          type="button"
          disabled={isPending || entries.length === 0}
          onClick={handleRequestConfirmation}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
            isReplaceMode
              ? "bg-rose-600 hover:bg-rose-700"
              : "bg-emerald-600 hover:bg-emerald-700"
          }`}
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving to Database...</span>
            </>
          ) : isReplaceMode ? (
            <>
              <Trash2 className="h-4 w-4" />
              <span>Replace Existing Stock ({entries.length} New)</span>
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              <span>
                Proceed to Confirm ({newCount} New, {updateCount} Update)
              </span>
            </>
          )}
        </button>
      </div>

      {/* Step 8: Owner Confirmation Modal (For both Merge & Replace) */}
      {showConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="owner-confirm-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  isReplaceMode
                    ? "bg-rose-50 text-rose-600"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {isReplaceMode ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <CheckCircle2 className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3
                  id="owner-confirm-modal-title"
                  className="text-base font-bold text-slate-900"
                >
                  {isReplaceMode
                    ? "Confirm Replace Existing Stock"
                    : "Confirm Inventory Merge & Update"}
                </h3>

                {isReplaceMode ? (
                  <>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      This will permanently delete all{" "}
                      <strong className="text-rose-700">
                        {existingStockCount.toLocaleString()}
                      </strong>{" "}
                      existing medicines and replace them with{" "}
                      <strong className="text-emerald-700">
                        {entries.length.toLocaleString()}
                      </strong>{" "}
                      medicines from this file.
                    </p>

                    <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-950">
                      <input
                        type="checkbox"
                        checked={replaceConfirmedCheck}
                        onChange={(e) =>
                          setReplaceConfirmedCheck(e.target.checked)
                        }
                        className="mt-0.5 h-4 w-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
                      />
                      <span>
                        I confirm that my current medicine stock will be
                        completely replaced and cannot be undone.
                      </span>
                    </label>
                  </>
                ) : (
                  <div className="mt-2 space-y-2 text-xs text-slate-600 sm:text-sm">
                    <p>
                      Ready to save these updates to your live pharmacy
                      inventory:
                    </p>
                    <ul className="space-y-1 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs">
                      <li>
                        • New medicines to add:{" "}
                        <strong className="text-emerald-700">
                          +{newCount.toLocaleString()}
                        </strong>
                      </li>
                      <li>
                        • Existing medicines to update:{" "}
                        <strong className="text-sky-700">
                          {updateCount.toLocaleString()}
                        </strong>
                      </li>
                      <li>
                        • Store stock timestamp &amp; upload history will be
                        updated automatically.
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  setShowConfirmModal(false);
                  setReplaceConfirmedCheck(false);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  isPending || (isReplaceMode && !replaceConfirmedCheck)
                }
                onClick={handleFinalConfirm}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
                  isReplaceMode
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {isReplaceMode ? (
                  <>
                    <Trash2 className="h-4 w-4" />
                    <span>Yes, Replace All Stock</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    <span>Confirm &amp; Save to Database</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}