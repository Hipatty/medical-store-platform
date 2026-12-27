import { Suspense } from "react";
import Link from "next/link";
import { AlertTriangle, ExternalLink, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireStoreOwnerContext } from "@/lib/auth/storeOwnerPermissions";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import StoreLogoManager from "@/components/admin/StoreLogoManager";
import WebsiteUrlManager from "@/components/admin/WebsiteUrlManager";
import HospitalPharmacyModeCard from "@/components/admin/HospitalPharmacyModeCard";
import StoreProfileForm, {
  type EditableStoreProfile,
} from "@/components/admin/StoreProfileForm";

interface FullEditableStore extends EditableStoreProfile {
  logo_url: string | null;
  is_hospital_pharmacy: boolean;
}

async function StoreProfilePageContent() {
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
              the platform administrator to activate your store profile.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const supabase = await createClient();
  const { data: fullStore } = await supabase
    .from("store_profile")
    .select(
      "store_name, category, address, city, district, state, pincode, phone, whatsapp, google_maps_url, opening_time, closing_time, weekly_holidays, emergency_phone, logo_url, is_hospital_pharmacy"
    )
    .eq("id", store.id)
    .single();

  if (!fullStore) {
    return (
      <section className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
        <p className="text-sm font-semibold">
          Unable to load your store profile right now. Please refresh the page.
        </p>
      </section>
    );
  }

  const storeData = fullStore as FullEditableStore;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
              Store Profile Manager
            </h1>
            <p className="text-xs text-slate-500">
              Update your website URL, store logo, Hospital Pharmacy Mode,
              pharmacy identity, address, timings, and contact details.
            </p>
          </div>
        </div>

        <Link
          href={`/${store.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
        >
          <span>Preview Website</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </header>

      {/* Task 8.8: Website URL & Slug Management */}
      <WebsiteUrlManager
        storeName={storeData.store_name}
        initialSlug={store.slug}
        isPublished={store.is_active}
      />

      {/* Task 8.4: Store Logo Manager */}
      <StoreLogoManager
        storeId={store.id}
        storeName={storeData.store_name}
        initialLogoUrl={storeData.logo_url}
      />

      {/* Task 8.5: Hospital Pharmacy Mode Switch */}
      <HospitalPharmacyModeCard
        initialEnabled={Boolean(storeData.is_hospital_pharmacy)}
      />

      {/* Task 8.1 & 8.7: Store Profile Form with Save Changes, Cancel & Preview */}
      <StoreProfileForm storeSlug={store.slug} initialData={storeData} />
    </div>
  );
}

export default function AdminStoreProfilePage() {
  return (
    <Suspense fallback={<LoadingIndicator message="Loading store profile..." />}>
      <StoreProfilePageContent />
    </Suspense>
  );
}