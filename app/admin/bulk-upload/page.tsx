import { Suspense } from "react";
import Link from "next/link";
import { AlertTriangle, History, Pill, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireStoreOwnerContext } from "@/lib/auth/storeOwnerPermissions";
import { buildMedicineIdentityKey } from "@/lib/inventory/medicineIdentity";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import BulkUploadManager from "@/components/admin/BulkUploadManager";

async function AdminBulkUploadPageContent() {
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
  const { data: existingRows } = await supabase
    .from("medicines")
    .select("brand_name, strength, dosage_form, pack_size, manufacturer")
    .eq("store_id", store.id);

  const existingIdentityKeys = Array.from(
    new Set(
      (existingRows ?? [])
        .filter((row) => Boolean(row.brand_name))
        .map((row) => buildMedicineIdentityKey(row))
    )
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
            <Upload className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
              Bulk Medicine Stock Upload
            </h1>
            <p className="text-xs text-slate-500">
              Upload .csv or .xlsx inventory exported from Marg, Vyapar, or any
              billing software with flexible column mapping.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/medicines"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Pill className="h-3.5 w-3.5" />
            <span>Medicine Inventory</span>
          </Link>

          <Link
            href="/admin/upload-history"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
          >
            <History className="h-3.5 w-3.5" />
            <span>Upload History</span>
          </Link>
        </div>
      </header>

      {/* Bulk Upload, Column Mapping & Live Preview Manager */}
      <BulkUploadManager existingIdentityKeys={existingIdentityKeys} />
    </div>
  );
}

export default function AdminBulkUploadPage() {
  return (
    <Suspense
      fallback={<LoadingIndicator message="Loading bulk upload tool..." />}
    >
      <AdminBulkUploadPageContent />
    </Suspense>
  );
}