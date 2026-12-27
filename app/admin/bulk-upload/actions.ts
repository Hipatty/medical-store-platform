"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { authorizeAdminAction } from "@/lib/auth/adminAuthorization";
import type { StockStatus } from "@/app/admin/medicines/actions";
import { buildMedicineIdentityKey } from "@/lib/inventory/medicineIdentity";

export type BulkUploadMode = "merge" | "replace";

export interface BulkMedicineItem {
  brand_name: string;
  generic_name: string | null;
  manufacturer: string | null;
  strength: string | null;
  category: string;
  dosage_form: string | null;
  pack_size: string | null;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
  stock_status: StockStatus;
  requires_prescription: boolean;
}

export interface BulkUploadPayload {
  fileName: string;
  softwareSource: string;
  mode: BulkUploadMode;
  confirmedByOwner?: boolean;
  confirmedReplace?: boolean;
  items: BulkMedicineItem[];
}

export interface BulkUploadResult {
  ok: boolean;
  message: string;
  mode: BulkUploadMode;
  insertedCount: number;
  updatedCount: number;
  replacedCount: number;
  skippedCount: number;
  stockUpdatedAt: string | null;
  historySaved: boolean;
  rolledBack?: boolean;
}

interface RpcTransactionResponse {
  inserted_count: number;
  updated_count: number;
  replaced_count: number;
  stock_updated_at: string | null;
  history_saved: boolean;
}

const VALID_STATUSES: readonly StockStatus[] = [
  "In Stock",
  "Low Stock",
  "Out of Stock",
];

function failResult(
  mode: BulkUploadMode,
  message: string,
  options?: { skippedCount?: number; rolledBack?: boolean }
): BulkUploadResult {
  return {
    ok: false,
    message,
    mode,
    insertedCount: 0,
    updatedCount: 0,
    replacedCount: 0,
    skippedCount: options?.skippedCount ?? 0,
    stockUpdatedAt: null,
    historySaved: false,
    rolledBack: options?.rolledBack ?? true,
  };
}

export async function processBulkMedicineUploadAction(
  payload: BulkUploadPayload
): Promise<BulkUploadResult> {
  const mode: BulkUploadMode = payload.mode === "replace" ? "replace" : "merge";

  const auth = await authorizeAdminAction({
    requiredPermission: "manage_medicines",
  });

  if (!auth.ok) {
    return failResult(mode, auth.error, { rolledBack: true });
  }

  if (payload.mode !== "merge" && payload.mode !== "replace") {
    return failResult(mode, "Invalid upload mode selected.");
  }

  if (!payload.confirmedByOwner) {
    return failResult(
      mode,
      "Owner confirmation is required before saving changes to the database."
    );
  }

  if (payload.mode === "replace" && !payload.confirmedReplace) {
    return failResult(
      mode,
      "Explicit confirmation is required before replacing your existing medicine inventory."
    );
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return failResult(mode, "No valid medicine rows found to import.");
  }

  if (payload.items.length > 5000) {
    return failResult(
      mode,
      "Maximum 5,000 rows are allowed per upload. Please split larger files."
    );
  }

  let skippedCount = 0;
  const seenInFile = new Map<string, BulkMedicineItem>();

  for (const item of payload.items) {
    const brandName = (item.brand_name ?? "").trim();
    if (brandName.length < 2) {
      skippedCount++;
      continue;
    }

    const safeStatus: StockStatus = VALID_STATUSES.includes(item.stock_status)
      ? item.stock_status
      : "In Stock";

    const identityKey = buildMedicineIdentityKey({
      brand_name: brandName,
      strength: item.strength,
      dosage_form: item.dosage_form,
      pack_size: item.pack_size,
      manufacturer: item.manufacturer,
    });

    seenInFile.set(identityKey, {
      brand_name: brandName,
      generic_name: item.generic_name?.trim() || null,
      manufacturer: item.manufacturer?.trim() || null,
      strength: item.strength?.trim() || null,
      category: item.category?.trim() || "Human",
      dosage_form: item.dosage_form?.trim() || null,
      pack_size: item.pack_size?.trim() || null,
      mrp: typeof item.mrp === "number" && item.mrp >= 0 ? item.mrp : null,
      ptr: typeof item.ptr === "number" && item.ptr >= 0 ? item.ptr : null,
      ptc: typeof item.ptc === "number" && item.ptc >= 0 ? item.ptc : null,
      stock_status: safeStatus,
      requires_prescription: Boolean(item.requires_prescription),
    });
  }

  if (seenInFile.size === 0) {
    return failResult(
      mode,
      "No valid medicines found after validation. Existing stock was not modified.",
      { skippedCount, rolledBack: true }
    );
  }

  const sanitizedItems = Array.from(seenInFile.values());
  const uploadedBy = auth.user.email ?? "Store Owner";
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("bulk_upsert_store_medicines", {
    p_store_id: auth.store.id,
    p_mode: mode,
    p_items: sanitizedItems,
    p_file_name: (payload.fileName || "inventory-upload").slice(0, 200),
    p_software_source: (payload.softwareSource || "auto").slice(0, 60),
    p_total_rows: payload.items.length,
    p_skipped_count: skippedCount,
    p_uploaded_by: uploadedBy.slice(0, 120),
  });

  if (error || !data) {
    const rawError =
      error?.message || "Unexpected database transaction error occurred.";

    const modeLabel = mode === "replace" ? "Replace" : "Merge";
    await supabase.from("upload_history").insert({
      store_id: auth.store.id,
      file_name: (payload.fileName || "inventory-upload").slice(0, 200),
      software_source: (payload.softwareSource || "auto").slice(0, 60),
      upload_mode: modeLabel,
      uploaded_by: uploadedBy.slice(0, 120),
      total_rows: payload.items.length,
      inserted_count: 0,
      updated_count: 0,
      skipped_count: payload.items.length,
      status: "failed",
      error_message: rawError.slice(0, 500),
    });

    const friendlyMessage = rawError.includes("bulk_upsert_store_medicines")
      ? "Database transaction function needs an update. Please run the latest SQL in Supabase SQL Editor and try again."
      : `Upload failed and transaction was rolled back: ${rawError}`;

    return failResult(mode, friendlyMessage, {
      skippedCount,
      rolledBack: true,
    });
  }

  const rpcResult = data as RpcTransactionResponse;
  const insertedCount = Number(rpcResult.inserted_count ?? 0);
  const updatedCount = Number(rpcResult.updated_count ?? 0);
  const replacedCount = Number(rpcResult.replaced_count ?? 0);

  revalidatePath("/admin/medicines");
  revalidatePath("/admin/bulk-upload");
  revalidatePath("/admin/upload-history");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);
  revalidatePath(`/${auth.store.slug}/medicines`);

  const successMessage =
    mode === "replace"
      ? `Existing stock replaced! ${replacedCount} old medicines removed and ${insertedCount} new medicines imported${
          skippedCount > 0 ? ` (${skippedCount} skipped)` : ""
        }.`
      : `Stock merged successfully! ${insertedCount} new added, ${updatedCount} existing updated${
          skippedCount > 0 ? `, ${skippedCount} skipped` : ""
        }.`;

  return {
    ok: true,
    message: successMessage,
    mode,
    insertedCount,
    updatedCount,
    replacedCount,
    skippedCount,
    stockUpdatedAt: rpcResult.stock_updated_at ?? null,
    historySaved: Boolean(rpcResult.history_saved),
    rolledBack: false,
  };
}