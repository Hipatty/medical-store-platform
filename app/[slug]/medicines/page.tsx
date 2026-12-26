import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getStoreBySlug } from "@/lib/supabase/storeQueries";
import {
  DEFAULT_MEDICINES_PAGE_SIZE,
  getLatestMedicineUpdateByStoreId,
  getPaginatedMedicinesByStoreId,
  type DosageFilterValue,
} from "@/lib/supabase/medicineQueries";
import type { MedicineCategory, StockStatus } from "@/types/medicine";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import StockLastUpdatedBanner from "@/components/store/StockLastUpdatedBanner";
import MedicineDirectoryList from "@/components/store/MedicineDirectoryList";

interface StoreMedicinesPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    stock?: string;
    category?: string;
    dosage?: string;
    page?: string;
  }>;
}

function parseStockParam(value?: string): "all" | StockStatus {
  if (value === "In Stock" || value === "Out of Stock") return value;
  return "all";
}

function parseCategoryParam(value?: string): "all" | MedicineCategory {
  if (value === "Human" || value === "Veterinary") return value;
  return "all";
}

function parseDosageParam(value?: string): DosageFilterValue {
  const allowed: DosageFilterValue[] = [
    "all",
    "tablet",
    "capsule",
    "syrup",
    "injection",
    "other",
  ];
  if (value && allowed.includes(value as DosageFilterValue)) {
    return value as DosageFilterValue;
  }
  return "all";
}

function parsePageParam(value?: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
}

async function StoreMedicinesContent({
  params,
  searchParams,
}: StoreMedicinesPageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const store = await getStoreBySlug(slug);

  if (!store) {
    notFound();
  }

  const search = (query.q ?? "").trim();
  const stock = parseStockParam(query.stock);
  const category = parseCategoryParam(query.category);
  const dosage = parseDosageParam(query.dosage);
  const page = parsePageParam(query.page);

  const [paginatedResult, latestMedicineUpdate] = await Promise.all([
    getPaginatedMedicinesByStoreId({
      storeId: store.id,
      isHospitalPharmacy: store.is_hospital_pharmacy,
      page,
      pageSize: DEFAULT_MEDICINES_PAGE_SIZE,
      search,
      stock,
      category,
      dosage,
    }),
    store.stock_updated_at
      ? Promise.resolve(store.stock_updated_at)
      : getLatestMedicineUpdateByStoreId(store.id),
  ]);

  const lastUpdatedAt = store.stock_updated_at ?? latestMedicineUpdate;

  return (
    <div className="space-y-5">
      {/* Task 5.2 & 5.7: Stock Last Updated & Outdated Warning Banner */}
      <StockLastUpdatedBanner updatedAt={lastUpdatedAt} />

      {/* Task 5.1–5.9: Server-Paginated Live Medicine Directory */}
      <MedicineDirectoryList
        medicines={paginatedResult.medicines}
        totalCount={paginatedResult.totalCount}
        currentPage={paginatedResult.currentPage}
        totalPages={paginatedResult.totalPages}
        pageSize={paginatedResult.pageSize}
        initialSearch={search}
        initialStock={stock}
        initialCategory={category}
        initialDosage={dosage}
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
  searchParams,
}: StoreMedicinesPageProps) {
  return (
    <Suspense fallback={<LoadingIndicator message="Loading medicines..." />}>
      <StoreMedicinesContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}