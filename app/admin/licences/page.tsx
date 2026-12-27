import { Suspense } from "react";
import Link from "next/link";
import { AlertTriangle, ExternalLink, FileBadge2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireStoreOwnerContext } from "@/lib/auth/storeOwnerPermissions";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import DrugLicenceManager, {
  type ManagedLicence,
} from "@/components/admin/DrugLicenceManager";

async function AdminLicencesPageContent() {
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

  const [storeAddressRes, licencesRes] = await Promise.all([
    supabase
      .from("store_profile")
      .select("address, city, district, state, pincode")
      .eq("id", store.id)
      .single(),
    supabase
      .from("store_licences")
      .select(
        "id, licence_number, licence_type, licence_holder_name, licensed_address, issue_date, validity_details, retention_details, is_verified"
      )
      .eq("store_id", store.id)
      .order("created_at", { ascending: true }),
  ]);

  const addr = storeAddressRes.data;
  const defaultStoreAddress = addr
    ? `${addr.address}, ${addr.city}, ${addr.district}, ${addr.state} - ${addr.pincode}`
    : "";

  const licences = (licencesRes.data ?? []) as ManagedLicence[];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
            <FileBadge2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
              Drug Licence Manager
            </h1>
            <p className="text-xs text-slate-500">
              Add, edit, and manage official Form 20 / 21 drug licences for{" "}
              <span className="font-semibold text-slate-700">
                {store.store_name}
              </span>
              .
            </p>
          </div>
        </div>

        <Link
          href={`/${store.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
        >
          <span>View Public Store</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </header>

      {/* Drug Licence CRUD Manager */}
      <DrugLicenceManager
        licences={licences}
        defaultStoreAddress={defaultStoreAddress}
      />
    </div>
  );
}

export default function AdminLicencesPage() {
  return (
    <Suspense
      fallback={<LoadingIndicator message="Loading drug licences..." />}
    >
      <AdminLicencesPageContent />
    </Suspense>
  );
}