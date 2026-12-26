import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
  STORE_OWNER_PERMISSIONS,
  type OwnedStoreSummary,
  type StoreOwnerPermission,
} from "@/lib/auth/storeOwnerPermissions";

export type AdminAuthResult =
  | {
      ok: true;
      user: User;
      store: OwnedStoreSummary;
      permissions: readonly StoreOwnerPermission[];
    }
  | {
      ok: false;
      status: 401 | 403;
      error: string;
    };

export interface AdminAuthorizationOptions {
  requiredPermission?: StoreOwnerPermission;
  targetStoreId?: string | null;
}

/**
 * Strict server-side authorization for Server Actions and API Route Handlers.
 * Always verifies session via Supabase Auth and resolves ownership from DB (owner_id = user.id).
 */
export async function authorizeAdminAction(
  options: AdminAuthorizationOptions = {}
): Promise<AdminAuthResult> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      status: 401,
      error: "Unauthorized: Please sign in to continue.",
    };
  }

  const { data: storeData, error: storeError } = await supabase
    .from("store_profile")
    .select(
      "id, owner_id, store_name, slug, category, city, district, state, is_hospital_pharmacy, is_active, stock_updated_at"
    )
    .eq("owner_id", user.id)
    .limit(1)
    .maybeSingle();

  if (storeError || !storeData) {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: No medical store is linked to your account.",
    };
  }

  const store = storeData as OwnedStoreSummary;

  if (options.targetStoreId && options.targetStoreId !== store.id) {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: You cannot access or modify another store's data.",
    };
  }

  if (
    options.requiredPermission &&
    !STORE_OWNER_PERMISSIONS.includes(options.requiredPermission)
  ) {
    return {
      ok: false,
      status: 403,
      error: `Forbidden: Missing permission (${options.requiredPermission}).`,
    };
  }

  return {
    ok: true,
    user,
    store,
    permissions: STORE_OWNER_PERMISSIONS,
  };
}

export type AdminApiAuthResult =
  | {
      ok: true;
      user: User;
      store: OwnedStoreSummary;
      permissions: readonly StoreOwnerPermission[];
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Convenience wrapper for Next.js API Route Handlers.
 * Returns a ready-to-return NextResponse (401 or 403) when unauthorized.
 */
export async function authorizeAdminApiRequest(
  options: AdminAuthorizationOptions = {}
): Promise<AdminApiAuthResult> {
  const result = await authorizeAdminAction(options);

  if (!result.ok) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: result.error },
        { status: result.status }
      ),
    };
  }

  return result;
}