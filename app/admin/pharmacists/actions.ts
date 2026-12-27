"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { authorizeAdminAction } from "@/lib/auth/adminAuthorization";
import {
  cleanOptionalText,
  cleanText,
  validateRequired,
  validateUrl,
} from "@/lib/validation/formValidators";

export interface PharmacistActionResult {
  ok: boolean;
  message: string;
}

export interface SavePharmacistPayload {
  id?: string | null;
  name: string;
  registration_number: string;
  council_name: string;
  photo_url: string | null;
  is_active: boolean;
}

export async function savePharmacistAction(
  payload: SavePharmacistPayload
): Promise<PharmacistActionResult> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_pharmacists",
  });

  if (!auth.ok) {
    return { ok: false, message: auth.error };
  }

  const name = cleanText(payload.name);
  const registration_number = cleanText(payload.registration_number);
  const council_name = cleanOptionalText(payload.council_name);
  const photo_url = cleanOptionalText(payload.photo_url);
  const is_active = Boolean(payload.is_active);

  const checks = [
    validateRequired(name, "Pharmacist Full Name", 2),
    validateRequired(registration_number, "Registration Number", 3),
    validateUrl(photo_url, { required: false, label: "Pharmacist Photo URL" }),
  ];

  const failedCheck = checks.find((c) => !c.valid);
  if (failedCheck) {
    return {
      ok: false,
      message: failedCheck.error ?? "Please check pharmacist details.",
    };
  }

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  if (payload.id) {
    const { error } = await supabase
      .from("pharmacists")
      .update({
        name,
        registration_number,
        council_name,
        photo_url,
        is_active,
        updated_at: nowIso,
      })
      .eq("id", payload.id)
      .eq("store_id", auth.store.id);

    if (error) {
      return {
        ok: false,
        message:
          error.message ||
          "Unable to update pharmacist details. Please try again.",
      };
    }
  } else {
    const { error } = await supabase.from("pharmacists").insert({
      store_id: auth.store.id,
      name,
      registration_number,
      council_name,
      photo_url,
      is_active,
      updated_at: nowIso,
    });

    if (error) {
      return {
        ok: false,
        message:
          error.message || "Unable to add new pharmacist. Please try again.",
      };
    }
  }

  await supabase
    .from("store_profile")
    .update({ updated_at: nowIso })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  revalidatePath("/admin/pharmacists");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);

  return {
    ok: true,
    message: payload.id
      ? "Pharmacist details updated successfully!"
      : "New pharmacist added successfully!",
  };
}

export async function togglePharmacistStatusAction(
  pharmacistId: string,
  nextActive: boolean
): Promise<PharmacistActionResult> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_pharmacists",
  });

  if (!auth.ok) {
    return { ok: false, message: auth.error };
  }

  const cleanedId = cleanText(pharmacistId);
  if (!cleanedId) {
    return { ok: false, message: "Invalid pharmacist ID." };
  }

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const { error } = await supabase
    .from("pharmacists")
    .update({
      is_active: nextActive,
      updated_at: nowIso,
    })
    .eq("id", cleanedId)
    .eq("store_id", auth.store.id);

  if (error) {
    return {
      ok: false,
      message: error.message || "Failed to update pharmacist status.",
    };
  }

  await supabase
    .from("store_profile")
    .update({ updated_at: nowIso })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  revalidatePath("/admin/pharmacists");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);

  return {
    ok: true,
    message: nextActive
      ? "Pharmacist marked as Active and published on your public page."
      : "Pharmacist marked as Inactive and hidden from your public page.",
  };
}