import { Suspense } from "react";
import { notFound } from "next/navigation";
import { MapPin, Store } from "lucide-react";
import { getStoreBySlug } from "@/lib/supabase/storeQueries";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import StoreCategoryBadge from "@/components/store/StoreCategoryBadge";
import StoreQuickActions from "@/components/store/StoreQuickActions";
import StoreContactSection from "@/components/store/StoreContactSection";

interface StoreHomePageProps {
  params: Promise<{ slug: string }>;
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
        <div className="mt-5 border-t border-slate-100 pt-5">
          <StoreQuickActions
            storeName={store.store_name}
            phone={store.phone}
            whatsapp={store.whatsapp}
            googleMapsUrl={store.google_maps_url}
            fullAddress={fullAddress}
          />
        </div>
      </section>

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
        timings={store.timings}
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