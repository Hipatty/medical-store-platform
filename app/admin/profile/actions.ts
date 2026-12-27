"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { authorizeAdminAction } from "@/lib/auth/adminAuthorization";
import {
  cleanOptionalText,
  cleanText,
  generateStoreSlug,
  validateEmail,
  validatePhoneNumber,
  validatePinCode,
  validateRequired,
  validateStoreSlug,
  validateUrl,
} from "@/lib/validation/formValidators";

export interface StoreProfileActionState {
  status: "idle" | "success" | "error";
  message: string | null;
}

export interface StoreLogoActionResult {
  ok: boolean;
  message: string;
}

export interface HospitalModeActionResult {
  ok: boolean;
  message: string;
}

export interface StoreSlugActionResult {
  ok: boolean;
  message: string;
  slug?: string;
  suggestedSlug?: string;
}

const VALID_CATEGORIES = ["Human", "Veterinary", "Both"] as const;
const STORE_LOGOS_BUCKET = "store-logos";

function extractStoragePathFromPublicUrl(
  publicUrl: string | null,
  bucketName: string
): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${bucketName}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = publicUrl.slice(idx + marker.length).split("?")[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export async function updateStoreProfileAction(
  _prevState: StoreProfileActionState,
  formData: FormData
): Promise<StoreProfileActionState> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_profile",
  });

  if (!auth.ok) {
    return { status: "error", message: auth.error };
  }

  const store_name = cleanText(formData.get("store_name"));
  const category = cleanText(formData.get("category"));
  const address = cleanText(formData.get("address"));
  const city = cleanText(formData.get("city"));
  const district = cleanText(formData.get("district"));
  const state = cleanText(formData.get("state"));
  const pincode = cleanText(formData.get("pincode"));
  const phone = cleanText(formData.get("phone"));
  const whatsapp = cleanOptionalText(formData.get("whatsapp"));
  const google_maps_url = cleanOptionalText(formData.get("google_maps_url"));
  const opening_time = cleanOptionalText(formData.get("opening_time"));
  const closing_time = cleanOptionalText(formData.get("closing_time"));
  const weekly_holidays = cleanOptionalText(formData.get("weekly_holidays"));
  const emergency_phone = cleanOptionalText(formData.get("emergency_phone"));
  const email = cleanOptionalText(formData.get("email"));

  const checks = [
    validateRequired(store_name, "Store Name", 2),
    validateRequired(address, "Full Address", 5),
    validateRequired(city, "City / Town", 2),
    validateRequired(district, "District", 2),
    validateRequired(state, "State", 2),
    validatePinCode(pincode),
    validatePhoneNumber(phone, { required: true, label: "Phone Number" }),
    validatePhoneNumber(whatsapp, { required: false, label: "WhatsApp Number" }),
    validatePhoneNumber(emergency_phone, {
      required: false,
      label: "Emergency Contact",
    }),
    validateEmail(email, { required: false, label: "Contact Email" }),
    validateUrl(google_maps_url, {
      required: false,
      label: "Google Maps URL",
    }),
  ];

  const failedCheck = checks.find((c) => !c.valid);
  if (failedCheck) {
    return {
      status: "error",
      message: failedCheck.error ?? "Please check your form inputs.",
    };
  }

  if (
    !VALID_CATEGORIES.includes(
      category as (typeof VALID_CATEGORIES)[number]
    )
  ) {
    return {
      status: "error",
      message: "Please select a valid Store Category.",
    };
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("store_profile")
    .update({
      store_name,
      category,
      address,
      city,
      district,
      state,
      pincode,
      phone,
      whatsapp,
      google_maps_url,
      opening_time,
      closing_time,
      weekly_holidays,
      emergency_phone,
      updated_at: new Date().toISOString(),
    })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  if (error) {
    return {
      status: "error",
      message:
        error.message || "Failed to update store profile. Please try again.",
    };
  }

  revalidatePath("/admin/profile");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);
  revalidatePath(`/${auth.store.slug}/medicines`);

  return {
    status: "success",
    message: "Store profile updated successfully! Changes are now live.",
  };
}

export async function updateStoreLogoAction(
  nextLogoUrl: string | null
): Promise<StoreLogoActionResult> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_profile",
  });

  if (!auth.ok) {
    return { ok: false, message: auth.error };
  }

  const cleanedUrl = cleanOptionalText(nextLogoUrl);
  const urlCheck = validateUrl(cleanedUrl, {
    required: false,
    label: "Store Logo URL",
  });

  if (!urlCheck.valid) {
    return {
      ok: false,
      message: urlCheck.error ?? "Invalid logo URL.",
    };
  }

  const supabase = await createClient();

  const { data: existingStore } = await supabase
    .from("store_profile")
    .select("logo_url")
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id)
    .maybeSingle();

  const previousLogoUrl = existingStore?.logo_url ?? null;

  const { error } = await supabase
    .from("store_profile")
    .update({
      logo_url: cleanedUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  if (error) {
    return {
      ok: false,
      message: error.message || "Failed to update store logo.",
    };
  }

  if (previousLogoUrl && previousLogoUrl !== cleanedUrl) {
    const oldPath = extractStoragePathFromPublicUrl(
      previousLogoUrl,
      STORE_LOGOS_BUCKET
    );
    if (oldPath && oldPath.startsWith(`${auth.store.id}/`)) {
      await supabase.storage.from(STORE_LOGOS_BUCKET).remove([oldPath]);
    }
  }

  revalidatePath("/admin/profile");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);
  revalidatePath(`/${auth.store.slug}/medicines`);

  return {
    ok: true,
    message: cleanedUrl
      ? "Store logo updated successfully! It is now live on your public store."
      : "Store logo removed successfully.",
  };
}

export async function updateHospitalPharmacyModeAction(
  isHospitalPharmacy: boolean
): Promise<HospitalModeActionResult> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_profile",
  });

  if (!auth.ok) {
    return { ok: false, message: auth.error };
  }

  const nextValue = Boolean(isHospitalPharmacy);
  const supabase = await createClient();

  const { error } = await supabase
    .from("store_profile")
    .update({
      is_hospital_pharmacy: nextValue,
      updated_at: new Date().toISOString(),
    })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  if (error) {
    return {
      ok: false,
      message:
        error.message || "Failed to update Hospital Pharmacy Mode setting.",
    };
  }

  revalidatePath("/admin/profile");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${auth.store.slug}`);
  revalidatePath(`/${auth.store.slug}/medicines`);

  return {
    ok: true,
    message: nextValue
      ? "Hospital Pharmacy Mode is now ON. Hospital price fields (PTR, PTC, MRP & Manufacturer) are active on your public store."
      : "Hospital Pharmacy Mode is now OFF. Standard retail pharmacy disclosure is active.",
  };
}

export async function updateStoreSlugAction(
  rawSlug: string,
  confirmedImpactWarning: boolean
): Promise<StoreSlugActionResult> {
  const auth = await authorizeAdminAction({
    requiredPermission: "manage_profile",
  });

  if (!auth.ok) {
    return { ok: false, message: auth.error };
  }

  const normalizedSlug = generateStoreSlug(rawSlug);
  const slugCheck = validateStoreSlug(normalizedSlug);

  if (!slugCheck.valid) {
    return {
      ok: false,
      message: slugCheck.error ?? "Please enter a valid website slug.",
    };
  }

  const previousSlug = auth.store.slug;
  if (normalizedSlug === previousSlug) {
    return {
      ok: true,
      slug: previousSlug,
      message: "Your website URL is already set to this slug.",
    };
  }

  // Enforce explicit confirmation when changing a published store's URL
  if (auth.store.is_active && !confirmedImpactWarning) {
    return {
      ok: false,
      message:
        "Please confirm that you understand changing a published URL will affect existing QR codes and shared links.",
    };
  }

  const supabase = await createClient();

  // Duplicate slug check across all stores (case-insensitive)
  const { data: existingMatch, error: lookupError } = await supabase
    .from("store_profile")
    .select("id, slug")
    .ilike("slug", normalizedSlug)
    .neq("id", auth.store.id)
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    return {
      ok: false,
      message: "Unable to verify URL availability right now. Please try again.",
    };
  }

  if (existingMatch) {
    const citySuffix = generateStoreSlug(auth.store.city || "");
    const suggestedSlug = citySuffix
      ? generateStoreSlug(`${normalizedSlug}-${citySuffix}`)
      : `${normalizedSlug}-${Math.floor(100 + Math.random() * 900)}`;

    return {
      ok: false,
      suggestedSlug,
      message: `The URL "/${normalizedSlug}" is already taken by another store. Duplicate slugs are not allowed.`,
    };
  }

  const { error: updateError } = await supabase
    .from("store_profile")
    .update({
      slug: normalizedSlug,
      updated_at: new Date().toISOString(),
    })
    .eq("id", auth.store.id)
    .eq("owner_id", auth.user.id);

  if (updateError) {
    // Handle DB unique constraint race condition cleanly
    if (updateError.code === "23505") {
      return {
        ok: false,
        message: `The URL "/${normalizedSlug}" is already in use. Please choose another unique slug.`,
      };
    }

    return {
      ok: false,
      message:
        updateError.message || "Failed to update website URL. Please try again.",
    };
  }

  // Revalidate admin shell, old public URL, and new public URL
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/profile");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/${previousSlug}`);
  revalidatePath(`/${previousSlug}/medicines`);
  revalidatePath(`/${normalizedSlug}`);
  revalidatePath(`/${normalizedSlug}/medicines`);

  return {
    ok: true,
    slug: normalizedSlug,
    message: `Website URL updated to "/${normalizedSlug}". Please regenerate and reprint your Store QR Code.`,
  };
}