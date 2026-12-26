import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { StoreWithDetails } from "@/types/store";

export const getStoreBySlug = cache(
  async (slug: string): Promise<StoreWithDetails | null> => {
    const normalizedSlug = slug.trim().toLowerCase();

    if (!normalizedSlug) {
      return null;
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("store_profile")
      .select(
        `
        *,
        store_licences (*),
        pharmacists (*)
      `
      )
      .eq("slug", normalizedSlug)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    // Sirf active pharmacists hi public website par dikhenge
    const activePharmacists = Array.isArray(data.pharmacists)
      ? data.pharmacists.filter((p: { is_active: boolean }) => p.is_active)
      : [];

    return {
      ...data,
      store_licences: Array.isArray(data.store_licences)
        ? data.store_licences
        : [],
      pharmacists: activePharmacists,
    } as StoreWithDetails;
  }
);