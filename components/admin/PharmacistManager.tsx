"use client";

import {
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  Camera,
  CheckCircle2,
  IdCard,
  Loader2,
  Pencil,
  Plus,
  Power,
  Save,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  savePharmacistAction,
  togglePharmacistStatusAction,
} from "@/app/admin/pharmacists/actions";

export interface ManagedPharmacist {
  id: string;
  name: string;
  registration_number: string;
  council_name: string | null;
  photo_url: string | null;
  is_active: boolean;
  is_verified?: boolean | null;
}

interface PharmacistManagerProps {
  storeId: string;
  pharmacists: ManagedPharmacist[];
}

interface PharmacistFormValues {
  id: string | null;
  name: string;
  registration_number: string;
  council_name: string;
  photo_url: string | null;
  is_active: boolean;
}

const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

function createEmptyForm(): PharmacistFormValues {
  return {
    id: null,
    name: "",
    registration_number: "",
    council_name: "",
    photo_url: null,
    is_active: true,
  };
}

export default function PharmacistManager({
  storeId,
  pharmacists,
}: PharmacistManagerProps) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();

  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [formValues, setFormValues] = useState<PharmacistFormValues>(() =>
    createEmptyForm()
  );
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const openAddForm = () => {
    setFeedback(null);
    setFormValues(createEmptyForm());
    setIsFormOpen(true);
  };

  const openEditForm = (item: ManagedPharmacist) => {
    setFeedback(null);
    setFormValues({
      id: item.id,
      name: item.name ?? "",
      registration_number: item.registration_number ?? "",
      council_name: item.council_name ?? "",
      photo_url: item.photo_url ?? null,
      is_active: Boolean(item.is_active),
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    if (isPending || isUploadingPhoto) return;
    setIsFormOpen(false);
  };

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setFeedback(null);

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setFeedback({
        type: "error",
        message: "Only JPG, PNG, or WebP images are allowed.",
      });
      return;
    }

    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      setFeedback({
        type: "error",
        message: "Photo must be 2 MB or smaller.",
      });
      return;
    }

    setIsUploadingPhoto(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${storeId}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("pharmacist-photos")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        setFeedback({
          type: "error",
          message:
            uploadError.message ||
            "Photo upload failed. Please verify the pharmacist-photos bucket.",
        });
        return;
      }

      const { data: publicData } = supabase.storage
        .from("pharmacist-photos")
        .getPublicUrl(filePath);

      setFormValues((prev) => ({
        ...prev,
        photo_url: publicData.publicUrl,
      }));
      setFeedback({
        type: "success",
        message: "Photo uploaded! Click Save Pharmacist to apply changes.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to upload photo right now. Please try again.",
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSave = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const result = await savePharmacistAction({
        id: formValues.id,
        name: formValues.name,
        registration_number: formValues.registration_number,
        council_name: formValues.council_name,
        photo_url: formValues.photo_url,
        is_active: formValues.is_active,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setFeedback({ type: "success", message: result.message });
      setIsFormOpen(false);
      router.refresh();
    });
  };

  const handleToggleStatus = (item: ManagedPharmacist) => {
    setFeedback(null);
    setTogglingId(item.id);

    startTransition(async () => {
      const result = await togglePharmacistStatusAction(
        item.id,
        !item.is_active
      );
      setTogglingId(null);

      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setFeedback({ type: "success", message: result.message });
      router.refresh();
    });
  };

  const activeCount = pharmacists.filter((p) => p.is_active).length;

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-600 sm:text-sm">
          {pharmacists.length === 0
            ? "No pharmacists added yet."
            : `${pharmacists.length} total (${activeCount} active)`}
        </p>

        {!isFormOpen && (
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add Pharmacist</span>
          </button>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium sm:text-sm ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <p>{feedback.message}</p>
        </div>
      )}

      {/* Add / Edit Pharmacist Form */}
      {isFormOpen && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  {formValues.id
                    ? "Edit Registered Pharmacist"
                    : "Add Registered Pharmacist"}
                </h2>
                <p className="text-xs text-slate-500">
                  Publish verified pharmacist details with their consent.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeForm}
              disabled={isPending || isUploadingPhoto}
              aria-label="Close form"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="mt-5 space-y-5">
            {/* Photo Upload Row */}
            <div className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {formValues.photo_url ? (
                  <img
                    src={formValues.photo_url}
                    alt="Pharmacist preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserCheck className="h-8 w-8 text-slate-300" />
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-800">
                  Pharmacist Photograph (Optional)
                </p>
                <p className="text-[11px] text-slate-500">
                  JPG, PNG, or WebP up to 2 MB. Displayed on your public store
                  page with pharmacist consent.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100">
                    {isUploadingPhoto ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Camera className="h-3.5 w-3.5" />
                        <span>
                          {formValues.photo_url
                            ? "Change Photo"
                            : "Upload Photo"}
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={isPending || isUploadingPhoto}
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                  </label>

                  {formValues.photo_url && (
                    <button
                      type="button"
                      disabled={isPending || isUploadingPhoto}
                      onClick={() =>
                        setFormValues((prev) => ({ ...prev, photo_url: null }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:border-rose-200 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Text Fields */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pharmacist_name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Pharmacist Full Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="pharmacist_name"
                  type="text"
                  required
                  disabled={isPending}
                  value={formValues.name}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g., Rajesh Kumar Sharma"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="registration_number"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Registration Number <span className="text-rose-600">*</span>
                </label>
                <input
                  id="registration_number"
                  type="text"
                  required
                  disabled={isPending}
                  value={formValues.registration_number}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      registration_number: e.target.value,
                    }))
                  }
                  placeholder="e.g., UPPC-45892"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="council_name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  State Pharmacy Council
                </label>
                <input
                  id="council_name"
                  type="text"
                  disabled={isPending}
                  value={formValues.council_name}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      council_name: e.target.value,
                    }))
                  }
                  placeholder="e.g., Uttar Pradesh Pharmacy Council"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            {/* Active / Inactive Checkbox */}
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
              <input
                type="checkbox"
                checked={formValues.is_active}
                disabled={isPending}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    is_active: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <div>
                <p className="text-xs font-semibold text-slate-900 sm:text-sm">
                  Active Pharmacist (Visible on Public Store Page)
                </p>
                <p className="text-[11px] text-slate-500">
                  Uncheck to mark as inactive without deleting their record.
                </p>
              </div>
            </label>

            {/* Form Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={closeForm}
                disabled={isPending || isUploadingPhoto}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending || isUploadingPhoto}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>
                      {formValues.id ? "Update Pharmacist" : "Save Pharmacist"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Pharmacists List */}
      {pharmacists.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <UserCheck className="mx-auto h-9 w-9 text-slate-300" />
          <h3 className="mt-3 text-sm font-bold text-slate-900">
            No Pharmacists Listed Yet
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Add your registered pharmacist with their registration number and
            photo for public regulatory disclosure.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {pharmacists.map((item) => {
            const isItemToggling = togglingId === item.id;
            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 shadow-2xs transition ${
                  item.is_active
                    ? "border-slate-200 bg-white"
                    : "border-slate-200/80 bg-slate-50/80 opacity-85"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Photo Avatar */}
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    {item.photo_url ? (
                      <img
                        src={item.photo_url}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserCheck className="h-7 w-7 text-slate-400" />
                    )}
                  </div>

                  {/* Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-bold text-slate-900">
                        {item.name}
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.is_active
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                            : "bg-slate-200/80 text-slate-600"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.is_active ? "bg-emerald-600" : "bg-slate-500"
                          }`}
                        />
                        {item.is_active ? "Active" : "Inactive"}
                      </span>
                      {item.is_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                          <BadgeCheck className="h-3 w-3" />
                          Verified
                        </span>
                      )}
                    </div>

                    <div className="mt-2 space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <IdCard className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="font-medium text-slate-500">
                          Reg No:
                        </span>
                        <span className="font-semibold text-slate-900">
                          {item.registration_number}
                        </span>
                      </p>

                      {item.council_name && (
                        <p className="flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{item.council_name}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    disabled={isPending}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleStatus(item)}
                    disabled={isPending}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                      item.is_active
                        ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    {isItemToggling ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Updating...</span>
                      </>
                    ) : (
                      <>
                        <Power className="h-3.5 w-3.5" />
                        <span>
                          {item.is_active ? "Set Inactive" : "Set Active"}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}