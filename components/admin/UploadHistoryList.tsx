"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Filter,
  History,
  Layers,
  Search,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { formatStockTimestampIST } from "@/lib/inventory/stockTimestamp";

export interface UploadHistoryRecord {
  id: string;
  file_name: string;
  software_source: string | null;
  upload_mode: string | null;
  uploaded_by: string | null;
  total_rows: number;
  inserted_count: number;
  updated_count: number;
  skipped_count: number;
  status: string;
  error_message: string | null;
  created_at: string;
}

interface UploadHistoryListProps {
  records: UploadHistoryRecord[];
  defaultOwnerEmail: string;
}

function resolveUploadMode(record: UploadHistoryRecord): "Merge" | "Replace" {
  const modeText = (record.upload_mode ?? "").toLowerCase();
  if (modeText.includes("replace")) return "Replace";
  if (modeText.includes("merge")) return "Merge";

  // Fallback for older rows created before upload_mode column
  const sourceText = (record.software_source ?? "").toLowerCase();
  if (sourceText.includes("replace")) return "Replace";
  return "Merge";
}

export default function UploadHistoryList({
  records,
  defaultOwnerEmail,
}: UploadHistoryListProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [modeFilter, setModeFilter] = useState<string>("ALL");

  const stats = useMemo(() => {
    let completed = 0;
    let failed = 0;
    for (const r of records) {
      if (r.status === "failed") failed++;
      else completed++;
    }
    return { total: records.length, completed, failed };
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return records.filter((record) => {
      const mode = resolveUploadMode(record);
      const isFailed = record.status === "failed";

      if (statusFilter === "completed" && isFailed) return false;
      if (statusFilter === "failed" && !isFailed) return false;
      if (modeFilter !== "ALL" && mode.toLowerCase() !== modeFilter) {
        return false;
      }

      if (q) {
        const haystack = [
          record.file_name,
          record.uploaded_by ?? defaultOwnerEmail,
          record.software_source ?? "",
          mode,
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      }

      return true;
    });
  }, [records, searchQuery, statusFilter, modeFilter, defaultOwnerEmail]);

  return (
    <div className="space-y-5">
      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            Total Uploads
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {stats.total}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-white px-4 py-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            Successful Uploads
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {stats.completed}
          </p>
        </div>

        <div className="rounded-xl border border-rose-200/80 bg-white px-4 py-3.5 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            Failed / Rolled Back
          </p>
          <p className="mt-1 text-2xl font-bold text-rose-700">
            {stats.failed}
          </p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by file name or uploaded by..."
              aria-label="Search upload history"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-4 pl-10 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Filter className="h-3.5 w-3.5" />
            </span>

            <select
              aria-label="Filter by upload mode"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Modes</option>
              <option value="merge">Merge</option>
              <option value="replace">Replace</option>
            </select>

            <select
              aria-label="Filter by upload status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>
      </section>

      {/* Empty State or History Table */}
      {filteredRecords.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <History className="mx-auto h-9 w-9 text-slate-300" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">
            {records.length === 0
              ? "No Bulk Uploads Yet"
              : "No Uploads Match Your Filter"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {records.length === 0
              ? "Once you upload a CSV or Excel stock file, your complete upload history will appear here."
              : "Try clearing your search or status filter."}
          </p>
          {records.length === 0 && (
            <Link
              href="/admin/bulk-upload"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Stock File</span>
            </Link>
          )}
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-bold text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">Upload Date</th>
                  <th className="px-4 py-3.5">File Name</th>
                  <th className="px-4 py-3.5">Total Medicines</th>
                  <th className="px-4 py-3.5">Upload Mode</th>
                  <th className="px-4 py-3.5">Upload Status</th>
                  <th className="px-4 py-3.5">Uploaded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                {filteredRecords.map((record) => {
                  const mode = resolveUploadMode(record);
                  const isFailed = record.status === "failed";
                  const uploader = record.uploaded_by || defaultOwnerEmail;

                  return (
                    <tr key={record.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-700">
                        {formatStockTimestampIST(record.created_at)}
                      </td>

                      <td className="max-w-[240px] px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" />
                          <span
                            title={record.file_name}
                            className="truncate font-bold text-slate-900"
                          >
                            {record.file_name}
                          </span>
                        </div>
                        {record.error_message && (
                          <p className="mt-1 line-clamp-2 text-[11px] text-rose-600">
                            {record.error_message}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p className="font-bold text-slate-900">
                          {record.total_rows.toLocaleString()}
                        </p>
                        {!isFailed && (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            +{record.inserted_count} new •{" "}
                            {record.updated_count} updated
                            {record.skipped_count > 0 &&
                              ` • ${record.skipped_count} skipped`}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        {mode === "Replace" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-inset ring-rose-600/20">
                            <Trash2 className="h-3 w-3" />
                            Replace
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 ring-1 ring-inset ring-sky-600/20">
                            <Layers className="h-3 w-3" />
                            Merge
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        {isFailed ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-inset ring-rose-600/20">
                            <AlertCircle className="h-3 w-3" />
                            Failed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                            <CheckCircle2 className="h-3 w-3" />
                            Completed
                          </span>
                        )}
                      </td>

                      <td className="max-w-[200px] truncate px-4 py-3.5 font-medium text-slate-600">
                        {uploader}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {filteredRecords.map((record) => {
              const mode = resolveUploadMode(record);
              const isFailed = record.status === "failed";
              const uploader = record.uploaded_by || defaultOwnerEmail;

              return (
                <article key={record.id} className="space-y-2.5 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" />
                      <p className="truncate font-bold text-slate-900">
                        {record.file_name}
                      </p>
                    </div>

                    {isFailed ? (
                      <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-inset ring-rose-600/20">
                        Failed
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        Completed
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {formatStockTimestampIST(record.created_at)}
                    </span>
                    <span className="font-semibold text-slate-800">
                      Mode: {mode}
                    </span>
                    <span className="font-semibold text-slate-800">
                      Total: {record.total_rows.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <User className="h-3 w-3 shrink-0 text-slate-400" />
                    <span className="truncate">Uploaded by: {uploader}</span>
                  </div>

                  {record.error_message && (
                    <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
                      {record.error_message}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}