import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type {
  MedicineCategory,
  PublicMedicine,
  StockStatus,
} from "@/types/medicine";

const RETAIL_PUBLIC_COLUMNS =
  "id, store_id, brand_name, generic_name, manufacturer, strength, dosage_form, pack_size, category, stock_status, mrp, ptc, updated_at";

const HOSPITAL_PUBLIC_COLUMNS =
  "id, store_id, brand_name, generic_name, manufacturer, strength, dosage_form, pack_size, category, stock_status, mrp, ptr, ptc, updated_at";

export const DEFAULT_MEDICINES_PAGE_SIZE = 24;

export type DosageFilterValue =
  | "all"
  | "tablet"
  | "capsule"
  | "syrup"
  | "injection"
  | "other";

export interface PaginatedMedicineParams {
  storeId: string;
  isHospitalPharmacy?: boolean;
  page?: number;
  pageSize?: number;
  search?: string;
  stock?: "all" | StockStatus;
  category?: "all" | MedicineCategory;
  dosage?: DosageFilterValue;
}

export interface PaginatedMedicinesResult {
  medicines: PublicMedicine[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
}

function sanitizePostgrestSearch(raw: string): string {
  // Remove characters that can break PostgREST .or() filter syntax
  return raw.replace(/[,()]/g, " ").trim();
}

export const getPaginatedMedicinesByStoreId = cache(
  async ({
    storeId,
    isHospitalPharmacy = false,
    page = 1,
    pageSize = DEFAULT_MEDICINES_PAGE_SIZE,
    search = "",
    stock = "all",
    category = "all",
    dosage = "all",
  }: PaginatedMedicineParams): Promise<PaginatedMedicinesResult> => {
    const supabase = await createClient();

    const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
    const safePageSize =
      Number.isFinite(pageSize) && pageSize >= 1 && pageSize <= 100
        ? Math.floor(pageSize)
        : DEFAULT_MEDICINES_PAGE_SIZE;

    const from = (safePage - 1) * safePageSize;
    const to = from + safePageSize - 1;

    const columns = isHospitalPharmacy
      ? HOSPITAL_PUBLIC_COLUMNS
      : RETAIL_PUBLIC_COLUMNS;

    let query = supabase
      .from("medicines")
      .select(columns, { count: "exact" })
      .eq("store_id", storeId);

    // Server-side case-insensitive search (Brand, Generic/Salt, Manufacturer)
    const cleanSearch = sanitizePostgrestSearch(search);
    if (cleanSearch.length > 0) {
      const pattern = `%${cleanSearch}%`;
      query = query.or(
        `brand_name.ilike.${pattern},generic_name.ilike.${pattern},manufacturer.ilike.${pattern}`
      );
    }

    // Stock status filter
    if (stock !== "all") {
      query = query.eq("stock_status", stock);
    }

    // Human / Veterinary category filter
    if (category !== "all") {
      query = query.eq("category", category);
    }

    // Dosage form filter
    if (dosage === "other") {
      query = query
        .not("dosage_form", "ilike", "%tablet%")
        .not("dosage_form", "ilike", "%capsule%")
        .not("dosage_form", "ilike", "%syrup%")
        .not("dosage_form", "ilike", "%injection%");
    } else if (dosage !== "all") {
      query = query.ilike("dosage_form", `%${dosage}%`);
    }

    const { data, count, error } = await query
      .order("brand_name", { ascending: true })
      .range(from, to);

    if (error || !data) {
      return {
        medicines: [],
        totalCount: 0,
        currentPage: safePage,
        pageSize: safePageSize,
        totalPages: 1,
      };
    }

    const totalCount = count ?? 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / safePageSize));

    return {
      medicines: data as unknown as PublicMedicine[],
      totalCount,
      currentPage: Math.min(safePage, totalPages),
      pageSize: safePageSize,
      totalPages,
    };
  }
);

export const getLatestMedicineUpdateByStoreId = cache(
  async (storeId: string): Promise<string | null> => {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("medicines")
      .select("updated_at")
      .eq("store_id", storeId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return (data as { updated_at: string | null }).updated_at ?? null;
  }
);