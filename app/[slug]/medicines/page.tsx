import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getStoreBySlug } from "@/lib/supabase/storeQueries";
import { getMedicinesByStoreId } from "@/lib/supabase/medicineQueries";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import StockLastUpdatedBanner from "@/components/store/StockLastUpdatedBanner";
import MedicineDirectoryList from "@/components/store/MedicineDirectoryList";

interface StoreMedicinesPageProps {
  params: Promise<{ slug: string }>;
}

async function StoreMedicinesContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) {
    notFound();
  }

  const medicines = await getMedicinesByStoreId(
    store.id,
    store.is_hospital_pharmacy
  );

  const latestMedicineUpdate =
    medicines.length > 0
      ? medicines.reduce(
          (latest, med) =>
            med.updated_at > latest ? med.updated_at : latest,
          medicines[0].updated_at
        )
      : null;

  const lastUpdatedAt = store.stock_updated_at ?? latestMedicineUpdate;

  return (
    <div className="space-y-5">
      {/* Task 5.2: Stock Last Updated Banner */}
      <StockLastUpdatedBanner updatedAt={lastUpdatedAt} />

      {/* Task 5.1–5.6: Live Medicine Directory, Search, Filters, Stock Contact & Hospital Pharmacy Mode */}
      <MedicineDirectoryList
        medicines={medicines}
        storeName={store.store_name}
        storePhone={store.phone}
        storeWhatsapp={store.whatsapp}
        isHospitalPharmacy={store.is_hospital_pharmacy}
      />
    </div>
  );
}

export default function StoreMedicinesPage({
  params,
}: StoreMedicinesPageProps) {
  return (
    <Suspense fallback={<LoadingIndicator message="Loading medicines..." />}>
      <StoreMedicinesContent params={params} />
    </Suspense>
  );
}