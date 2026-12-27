"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { authorizeAdminAction } from "@/lib/auth/adminAuthorization";
import {
  cleanOptionalText,
  cleanText,
  validateRequired,
} from "@/lib/validation/formValidators";

export type StockStatus = "In Stock" | "Low Stock" | "Out of Stock";

const VALID_STOCK_STATUSES: readonly StockStatus[] = [
  "In Stock",
  "Low Stock",
  "Out of Stock",
];

export interface MedicineActionResult {
  ok: boolean;
  message: string;
}

export interface SaveMedicinePayload {
  id?: string | null;
  brand_name: string;
  generic_name: string;
  manufacturer: string;
  category: string;
  dosage_form: string;
  pack_size: string;
  mrp: string;
  ptr: string;
  ptc: string;
  stock_status: StockStatus;
  requires_prescription: boolean;
}

function parseOptionalPrice(
  raw: string,
  label: string
): { valid: true; value: number | null } | { valid: false; error: string } {
  const cleaned = cleanText(raw);
  if (!cleaned) {
    return { valid: true, value: null };
  }

  const parsed = Number(cleaned);
  if (Number.isNaN(parsed) || !Number.isFinite(parsed) || parsed < 0) {
    return {
      valid: false,
      error: `${label} must be a valid non-negative number.`,
    };
  }

  return { valid: true, value: Math.round(parsed * 100) / 100 };
}

export async function saveMedicineAction(
  payload: SaveMedicinePayload
): Promise<MedicineActionResult> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_medicines",
  });

  if (!auth.ok) {
    return { ok: false, message: auth.error };
  }

  const brand_name = cleanText(payload.brand_name);
  const generic_name = cleanOptionalText(payload.generic_name);
  const manufacturer = cleanOptionalText(payload.manufacturer);
  const category = cleanOptionalText(payload.category) ?? "Human";
  const dosage_form = cleanOptionalText(payload.dosage_form);
  const pack_size = cleanOptionalText(payload.pack_size);
  const stock_status = payload.stock_status;
  const requires_prescription = Boolean(payload.requires_prescription);

  const nameCheck = validateRequired(brand_name, "Medicine / Brand Name", 2);
  if (!nameCheck.valid) {
    return {
      ok: false,
      message: nameCheck.error ?? "Medicine Name is required.",
    };
  }

  if (auth.store.is_hospital_pharmacy && !manufacturer) {
    return {
      ok: false,
      message:
        "Manufacturer name is required when Hospital Pharmacy Mode is ON.",
    };
  }

  if (!VALID_STOCK_STATUSES.includes(stock_status)) {
    return {
      ok: false,
      message: "Please select a valid stock status.",
    };
  }

  const mrpRes = parseOptionalPrice(payload.mrp, "MRP");
  if (!mrpRes.valid) return { ok: false, message: mrpRes.error };

  const ptrRes = parseOptionalPrice(payload.ptr, "PTR");
  if (!ptrRes.valid) return { ok: false, message: ptrRes.error };

  const ptcRes = parseOptionalPrice(payload.ptc, "PTC");
  if (!ptcRes.valid) return { ok: false, message: ptcRes.error };

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  if (payload.id) {
    const { error } = await supabase
      .from("medicines")
      .update({
        brand_name,
        generic_name,
        manufacturer,
        category,
        dosage_form,
        pack_size,
        mrp: mrpRes.value,
        ptr: ptrRes.value,
        ptc: ptcRes.value,
        stock_status,
        requires_prescription,
        updated_at: nowIso,
      })
      .eq("id", payload.id)
      .eq("store_id", auth.store.id);

    if (error) {
      return {
        ok: false,
        message: error.message || "Failed to update medicine details.",
      };
    }
  } else {
    const { error } = await supabase.from("medicines").insert({
      store_id: auth.store.id,
      brand_name,
      generic_name,
      manufacturer,
      category,
      dosage_form,
      pack_size,
      mrp: mrpRes.value,
      ptr: ptrRes.value,
      ptc: ptcRes.value,
      stock_status,
      requires_prescription,
      updated_at: nowIso,
    });

    if (error) {
      return {
        ok: false,
        message: error.message || "Failed to add new medicine.",
      };
    }
  }

  // Task 9.12: Record manual stock change timestamp ONLY.
  // Do NOT update stock_updated_at (weekly verified timestamp) on single manual edits.
  await supabase
    .from("store_profile")
    .update({
      manual_stock_updated_at: nowIso,
      updated_at: nowIso,
    })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  revalidatePath("/admin/medicines");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);
  revalidatePath(`/${auth.store.slug}/medicines`);

  return {
    ok: true,
    message: payload.id
      ? `"${brand_name}" updated successfully!`
      : `"${brand_name}" added to your medicine inventory!`,
  };
}

export async function updateMedicineStockStatusAction(
  medicineId: string,
  nextStatus: StockStatus
): Promise<MedicineActionResult> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_medicines",
  });

  if (!auth.ok) {
    return { ok: false, message: auth.error };
  }

  const cleanedId = cleanText(medicineId);
  if (!cleanedId) {
    return { ok: false, message: "Invalid medicine ID." };
  }

  if (!VALID_STOCK_STATUSES.includes(nextStatus)) {
    return { ok: false, message: "Invalid stock status." };
  }

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const { error } = await supabase
    .from("medicines")
    .update({
      stock_status: nextStatus,
      updated_at: nowIso,
    })
    .eq("id", cleanedId)
    .eq("store_id", auth.store.id);

  if (error) {
    return {
      ok: false,
      message: error.message || "Failed to update stock status.",
    };
  }

  // Task 9.12: Record manual stock change timestamp without altering weekly verification
  await supabase
    .from("store_profile")
    .update({
      manual_stock_updated_at: nowIso,
      updated_at: nowIso,
    })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  revalidatePath("/admin/medicines");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);
  revalidatePath(`/${auth.store.slug}/medicines`);

  return {
    ok: true,
    message: `Stock status updated to "${nextStatus}".`,
  };
}

export async function deleteMedicineAction(
  medicineId: string
): Promise<MedicineActionResult> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_medicines",
  });

  if (!auth.ok) {
    return { ok: false, message: auth.error };
  }

  const cleanedId = cleanText(medicineId);
  if (!cleanedId) {
    return { ok: false, message: "Invalid medicine ID." };
  }

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const { error } = await supabase
    .from("medicines")
    .delete()
    .eq("id", cleanedId)
    .eq("store_id", auth.store.id);

  if (error) {
    return {
      ok: false,
      message: error.message || "Failed to delete medicine.",
    };
  }

  // Task 9.12: Record manual stock change timestamp without altering weekly verification
  await supabase
    .from("store_profile")
    .update({
      manual_stock_updated_at: nowIso,
      updated_at: nowIso,
    })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  revalidatePath("/admin/medicines");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);
  revalidatePath(`/${auth.store.slug}/medicines`);

  return {
    ok: true,
    message: "Medicine deleted from inventory.",
  };
}