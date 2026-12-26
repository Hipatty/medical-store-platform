import { Suspense } from "react";
import { notFound } from "next/navigation";
import { MapPin, Store } from "lucide-react";
import { getStoreBySlug } from "@/lib/supabase/storeQueries";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import StoreCategoryBadge from "@/components/store/StoreCategoryBadge";
import StoreQuickActions from "@/components/store/StoreQuickActions";
import StockLastUpdatedBanner from "@/components/store/StockLastUpdatedBanner";
import InspectorSummaryCard from "@/components/store/InspectorSummaryCard";
import DrugLicenceSection from "@/components/store/DrugLicenceSection";
import RegisteredPharmacistSection from "@/components/store/RegisteredPharmacistSection";
import StoreContactSection from "@/components/store/StoreContactSection";

interface StoreHomePageProps {
  params: Promise<{ slug: string }>;
}

function formatStoreTimings(
  openingTime: string | null,
  closingTime: string | null
): string | null {
  if (openingTime && closingTime) {
    return `${openingTime} - ${closingTime}`;
  }
  if (openingTime) {
    return `Opens at ${openingTime}`;
  }
  if (closingTime) {
    return `Closes at ${closingTime}`;
  }
  return null;
}

async function StoreHomeContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) {
    notFound();
  }

  const fullAddress = `${store.address}, ${store.city}, ${store.district}, ${store.state} - ${store.pincode}`;
  const storeTimings = formatStoreTimings(
    store.opening_time,
    store.closing_time
  );

  return (
    <div className="space-y-6">
      {/* Store Identity Banner */}
      <section className="medical-card p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-medical-green-50 text-medical-green-600">
            <Store className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {store.store_name}
              </h1>
              <StoreCategoryBadge
                category={store.category}
                isHospitalPharmacy={store.is_hospital_pharmacy}
                size="md"
              />
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>{fullAddress}</span>
            </p>
          </div>
        </div>

        {/* Task 3.6: Quick Action Buttons */}
        <div className="mt-5 border-t border-slate-100 pt-5 print:hidden">
          <StoreQuickActions
            storeName={store.store_name}
            phone={store.phone}
            whatsapp={store.whatsapp}
            googleMapsUrl={store.google_maps_url}
            fullAddress={fullAddress}
          />
        </div>
      </section>

      {/* Task 5.2: Stock Last Updated Banner */}
      <StockLastUpdatedBanner updatedAt={store.stock_updated_at} />

      {/* Task 4.5: Inspector-Friendly Open Regulatory Overview */}
      <InspectorSummaryCard
        storeName={store.store_name}
        licensedAddress={fullAddress}
        licences={store.store_licences}
        pharmacists={store.pharmacists}
      />

      {/* Task 4.1 & 4.3: Drug Licence Information Cards */}
      <DrugLicenceSection
        licences={store.store_licences}
        licensedAddress={fullAddress}
      />

      {/* Task 4.2, 4.3 & 4.4: Registered Pharmacist Cards */}
      <RegisteredPharmacistSection pharmacists={store.pharmacists} />

      {/* Task 3.5: Store Contact, Timings & Location Section */}
      <StoreContactSection
        storeName={store.store_name}
        address={store.address}
        city={store.city}
        district={store.district}
        state={store.state}
        pincode={store.pincode}
        phone={store.phone}
        whatsapp={store.whatsapp}
        timings={storeTimings}
        googleMapsUrl={store.google_maps_url}
      />
    </div>
  );
}

export default function StoreHomePage({ params }: StoreHomePageProps) {
  return (
    <Suspense
      fallback={<LoadingIndicator message="Loading store details..." />}
    >
      <StoreHomeContent params={params} />
    </Suspense>
  );
}