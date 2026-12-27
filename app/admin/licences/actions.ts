"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { authorizeAdminAction } from "@/lib/auth/adminAuthorization";
import {
  cleanOptionalText,
  cleanText,
  normalizeLicenceNumber,
  validateRequired,
} from "@/lib/validation/formValidators";

export interface LicenceActionResult {
  ok: boolean;
  message: string;
}

export interface SaveLicencePayload {
  id?: string | null;
  licence_number: string;
  licence_type: string;
  licence_holder_name: string;
  licensed_address: string;
  issue_date: string;
  validity_details: string;
  retention_details: string;
}

export async function saveLicenceAction(
  payload: SaveLicencePayload
): Promise<LicenceActionResult> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_licences",
  });

  if (!auth.ok) {
    return { ok: false, message: auth.error };
  }

  const licence_number = cleanText(payload.licence_number);
  const licence_type = cleanText(payload.licence_type);
  const licence_holder_name = cleanText(payload.licence_holder_name);
  const licensed_address = cleanOptionalText(payload.licensed_address);
  const issue_date = cleanOptionalText(payload.issue_date);
  const validity_details = cleanOptionalText(payload.validity_details);
  const retention_details = cleanOptionalText(payload.retention_details);

  // Required fields validation
  const checks = [
    validateRequired(licence_number, "Drug Licence Number", 3),
    validateRequired(licence_type, "Licence Type / Form", 2),
    validateRequired(licence_holder_name, "Licence Holder Name", 2),
  ];

  const failedCheck = checks.find((c) => !c.valid);
  if (failedCheck) {
    return {
      ok: false,
      message: failedCheck.error ?? "Please fill all required licence fields.",
    };
  }

  const supabase = await createClient();

  // Duplicate Licence Detection (case-insensitive & space/hyphen normalized)
  const { data: existingLicences, error: fetchError } = await supabase
    .from("store_licences")
    .select("id, licence_number")
    .eq("store_id", auth.store.id);

  if (fetchError) {
    return {
      ok: false,
      message: "Unable to verify existing licences. Please try again.",
    };
  }

  const targetNormalized = normalizeLicenceNumber(licence_number);
  const duplicate = (existingLicences ?? []).find(
    (item) =>
      item.id !== payload.id &&
      normalizeLicenceNumber(item.licence_number) === targetNormalized
  );

  if (duplicate) {
    return {
      ok: false,
      message: `Duplicate licence detected: "${duplicate.licence_number}" is already listed for your store.`,
    };
  }

  const nowIso = new Date().toISOString();

  if (payload.id) {
    const { error } = await supabase
      .from("store_licences")
      .update({
        licence_number,
        licence_type,
        licence_holder_name,
        licensed_address,
        issue_date,
        validity_details,
        retention_details,
        updated_at: nowIso,
      })
      .eq("id", payload.id)
      .eq("store_id", auth.store.id);

    if (error) {
      return {
        ok: false,
        message:
          error.message ||
          "Unable to update licence details. Please try again.",
      };
    }
  } else {
    const { error } = await supabase.from("store_licences").insert({
      store_id: auth.store.id,
      licence_number,
      licence_type,
      licence_holder_name,
      licensed_address,
      issue_date,
      validity_details,
      retention_details,
      updated_at: nowIso,
    });

    if (error) {
      return {
        ok: false,
        message:
          error.message || "Unable to add new licence. Please try again.",
      };
    }
  }

  await supabase
    .from("store_profile")
    .update({ updated_at: nowIso })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  revalidatePath("/admin/licences");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);
  revalidatePath(`/${auth.store.slug}/medicines`);

  return {
    ok: true,
    message: payload.id
      ? "Drug licence updated successfully!"
      : "New drug licence added successfully!",
  };
}

export async function deleteLicenceAction(
  licenceId: string
): Promise<LicenceActionResult> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_licences",
  });

  if (!auth.ok) {
    return { ok: false, message: auth.error };
  }

  const cleanedId = cleanText(licenceId);
  if (!cleanedId) {
    return { ok: false, message: "Invalid licence ID." };
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("store_licences")
    .delete()
    .eq("id", cleanedId)
    .eq("store_id", auth.store.id);

  if (error) {
    return {
      ok: false,
      message: error.message || "Failed to delete drug licence.",
    };
  }

  await supabase
    .from("store_profile")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  revalidatePath("/admin/licences");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);
  revalidatePath(`/${auth.store.slug}/medicines`);

  return {
    ok: true,
    message: "Drug licence deleted successfully.",
  };
}