import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { requireAdminUser } from "@/lib/auth/requireAdminAuth";

export const STORE_OWNER_PERMISSIONS = [
  "manage_profile",
  "manage_pharmacists",
  "manage_licences",
  "manage_medicines",
  "generate_qr",
  "view_upload_history",
] as const;

export type StoreOwnerPermission = (typeof STORE_OWNER_PERMISSIONS)[number];

export interface OwnedStoreSummary {
  id: string;
  owner_id: string;
  store_name: string;
  slug: string;
  category: string;
  city: string;
  district: string;
  state: string;
  is_hospital_pharmacy: boolean;
  is_active: boolean;
  stock_updated_at: string | null;
}

export interface StoreOwnerContext {
  user: User;
  store: OwnedStoreSummary | null;
  permissions: readonly StoreOwnerPermission[];
}

export function hasStoreOwnerPermission(
  context: StoreOwnerContext,
  permission: StoreOwnerPermission
): boolean {
  if (!context.store) return false;
  return context.permissions.includes(permission);
}

/**
 * Fetches the currently authenticated admin user and ONLY the store
 * owned by them (owner_id = user.id). Never accepts a client-supplied storeId.
 */
export const requireStoreOwnerContext = cache(
  async (): Promise<StoreOwnerContext> => {
    const user = await requireAdminUser();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("store_profile")
      .select(
        "id, owner_id, store_name, slug, category, city, district, state, is_hospital_pharmacy, is_active, stock_updated_at"
      )
      .eq("owner_id", user.id)
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return {
        user,
        store: null,
        permissions: [],
      };
    }

    return {
      user,
      store: data as OwnedStoreSummary,
      permissions: STORE_OWNER_PERMISSIONS,
    };
  }
);

/**
 * Reusable guard for Server Actions & API routes.
 * Ensures the logged-in owner actually owns the target storeId
 * and holds the required permission before any read/write operation.
 */
export async function assertStoreOwnership(
  targetStoreId: string,
  requiredPermission: StoreOwnerPermission
): Promise<{ user: User; store: OwnedStoreSummary }> {
  const context = await requireStoreOwnerContext();

  if (!context.store) {
    throw new Error("No medical store is linked to your account.");
  }

  if (context.store.id !== targetStoreId) {
    throw new Error(
      "Unauthorized: You do not have permission to access another store."
    );
  }

  if (!hasStoreOwnerPermission(context, requiredPermission)) {
    throw new Error(
      `Forbidden: Missing required permission (${requiredPermission}).`
    );
  }

  return {
    user: context.user,
    store: context.store,
  };
}