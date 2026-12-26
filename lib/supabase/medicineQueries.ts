import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { PublicMedicine } from "@/types/medicine";

const RETAIL_PUBLIC_COLUMNS =
  "id, store_id, brand_name, generic_name, manufacturer, strength, dosage_form, pack_size, category, stock_status, mrp, ptc, updated_at";

const HOSPITAL_PUBLIC_COLUMNS =
  "id, store_id, brand_name, generic_name, manufacturer, strength, dosage_form, pack_size, category, stock_status, mrp, ptr, ptc, updated_at";

export const getMedicinesByStoreId = cache(
  async (
    storeId: string,
    isHospitalPharmacy = false
  ): Promise<PublicMedicine[]> => {
    const supabase = await createClient();

    const columns = isHospitalPharmacy
      ? HOSPITAL_PUBLIC_COLUMNS
      : RETAIL_PUBLIC_COLUMNS;

    const { data, error } = await supabase
      .from("medicines")
      .select(columns)
      .eq("store_id", storeId)
      .order("brand_name", { ascending: true });

    if (error || !data) {
      return [];
    }

    return data as unknown as PublicMedicine[];
  }
);