import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { PublicMedicine } from "@/types/medicine";

export const getMedicinesByStoreId = cache(
  async (storeId: string): Promise<PublicMedicine[]> => {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("medicines")
      .select(
        "id, store_id, brand_name, generic_name, manufacturer, strength, dosage_form, pack_size, category, stock_status, mrp, ptc, updated_at"
      )
      .eq("store_id", storeId)
      .order("brand_name", { ascending: true });

    if (error || !data) {
      return [];
    }

    return data as PublicMedicine[];
  }
);