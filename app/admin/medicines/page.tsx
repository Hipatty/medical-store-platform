import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  ExternalLink,
  Pill,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireStoreOwnerContext } from "@/lib/auth/storeOwnerPermissions";
import {
  formatStockTimestampIST,
  getWeeklyVerificationStatus,
} from "@/lib/inventory/stockTimestamp";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import MedicineInventoryManager, {
  type ManagedMedicine,
} from "@/components/admin/MedicineInventoryManager";

async function AdminMedicinesPageContent() {
  const { store } = await requireStoreOwnerContext();

  if (!store) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-amber-950">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <h1 className="text-sm font-bold text-amber-900 sm:text-base">
              No Medical Store Assigned
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-amber-800 sm:text-sm">
              Your account is not linked to a medical store yet. Please contact
              the platform administrator to activate your store.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const supabase = await createClient();

  const [medicinesRes, timestampsRes] = await Promise.all([
    supabase
      .from("medicines")
      .select(
        "id, brand_name, generic_name, manufacturer, strength, category, dosage_form, pack_size, mrp, ptr, ptc, stock_status, requires_prescription, updated_at"
      )
      .eq("store_id", store.id)
      .order("brand_name", { ascending: true }),
    supabase
      .from("store_profile")
      .select("stock_updated_at, manual_stock_updated_at")
      .eq("id", store.id)
      .maybeSingle(),
  ]);

  const medicines = (medicinesRes.data ?? []) as ManagedMedicine[];
  const stockUpdatedAt =
    (timestampsRes.data?.stock_updated_at as string | null) ?? null;
  const manualStockUpdatedAt =
    (timestampsRes.data?.manual_stock_updated_at as string | null) ?? null;

  const weeklyStatus = getWeeklyVerificationStatus(stockUpdatedAt);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
            <Pill className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
              Medicine Inventory
            </h1>
            <p className="text-xs text-slate-500">
              Add, edit, search, filter, export, and toggle live stock status
              for{" "}
              <span className="font-semibold text-slate-700">
                {store.store_name}
              </span>
              .
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/bulk-upload"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Bulk Upload</span>
          </Link>

          <Link
            href={`/${store.slug}/medicines`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
          >
            <span>View Public Stock</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Weekly Verified vs Manual Stock Timestamp Strip */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 shadow-2xs ${
            weeklyStatus.isVerified
              ? "border-emerald-200 bg-emerald-50/60"
              : "border-amber-200 bg-amber-50/60"
          }`}
        >
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              weeklyStatus.isVerified
                ? "bg-emerald-600 text-white"
                : "bg-amber-600 text-white"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold text-slate-900">
                Full Stock Upload (Weekly Verified)
              </p>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  weeklyStatus.isVerified
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {weeklyStatus.label}
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-slate-700">
              Last Bulk Upload: {formatStockTimestampIST(stockUpdatedAt)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Automatically updated on successful CSV / Excel bulk stock upload.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Clock className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900">
              Last Manual Stock Edit
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-700">
              {formatStockTimestampIST(manualStockUpdatedAt)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Recorded separately — editing a single medicine does not mark the
              full stock as weekly verified.
            </p>
          </div>
        </div>
      </section>

      {/* Manual Medicine Inventory Manager + CSV/Excel Export */}
      <MedicineInventoryManager
        storeSlug={store.slug}
        medicines={medicines}
        isHospitalPharmacy={store.is_hospital_pharmacy}
      />
    </div>
  );
}

export default function AdminMedicinesPage() {
  return (
    <Suspense
      fallback={<LoadingIndicator message="Loading medicine inventory..." />}
    >
      <AdminMedicinesPageContent />
    </Suspense>
  );
}