"use client";

import { useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { validateImageFile } from "@/lib/validation/formValidators";
import { updateStoreLogoAction } from "@/app/admin/profile/actions";

interface StoreLogoManagerProps {
  storeId: string;
  storeName: string;
  initialLogoUrl: string | null;
}

export default function StoreLogoManager({
  storeId,
  storeName,
  initialLogoUrl,
}: StoreLogoManagerProps) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();

  const [logoUrl, setLogoUrl] = useState<string | null>(initialLogoUrl);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [confirmRemove, setConfirmRemove] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const isBusy = isUploading || isPending;

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setFeedback(null);
    setConfirmRemove(false);

    const imageCheck = validateImageFile(file, { maxSizeMB: 2 });
    if (!imageCheck.valid) {
      setFeedback({
        type: "error",
        message: imageCheck.error ?? "Invalid image file.",
      });
      return;
    }

    setIsUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const filePath = `${storeId}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("store-logos")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        setFeedback({
          type: "error",
          message:
            uploadError.message ||
            "Logo upload failed. Please check the store-logos storage bucket.",
        });
        return;
      }

      const { data: publicData } = supabase.storage
        .from("store-logos")
        .getPublicUrl(filePath);

      const uploadedUrl = publicData.publicUrl;

      startTransition(async () => {
        const result = await updateStoreLogoAction(uploadedUrl);
        if (!result.ok) {
          setFeedback({ type: "error", message: result.message });
          return;
        }

        setLogoUrl(uploadedUrl);
        setFeedback({ type: "success", message: result.message });
        router.refresh();
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Unable to upload logo right now. Please try again.",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveLogo = () => {
    setFeedback(null);

    startTransition(async () => {
      const result = await updateStoreLogoAction(null);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setLogoUrl(null);
      setConfirmRemove(false);
      setFeedback({ type: "success", message: result.message });
      router.refresh();
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <ImageIcon className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            Store Logo Manager
          </h2>
          <p className="text-xs text-slate-500">
            Upload, preview, replace, or remove the logo displayed on your
            public pharmacy header.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mt-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium sm:text-sm ${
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

      <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={`${storeName} logo preview`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-center text-slate-400">
              <ImageIcon className="h-7 w-7" />
              <span className="mt-1 text-[10px] font-medium">No Logo</span>
            </div>
          )}
        </div>

        <div className="flex-1 space-y-3">
          <div>
            <p className="text-xs font-semibold text-slate-800 sm:text-sm">
              {logoUrl ? "Current Store Logo" : "Upload Your Store Logo"}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Recommended: Square image (e.g., 512×512 px). Supported formats:
              JPG, PNG, WebP (Max 2 MB).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                isBusy
                  ? "cursor-not-allowed bg-emerald-600/60 text-white"
                  : "cursor-pointer bg-emerald-600 text-white shadow-2xs hover:bg-emerald-700"
              }`}
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{isUploading ? "Uploading..." : "Saving..."}</span>
                </>
              ) : logoUrl ? (
                <>
                  <RefreshCw className="h-4 w-4" />
                  <span>Replace Logo</span>
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  <span>Upload Logo</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={isBusy}
                onChange={handleFileSelect}
                className="sr-only"
              />
            </label>

            {logoUrl && !confirmRemove && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmRemove(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                <Trash2 className="h-4 w-4" />
                <span>Remove Logo</span>
              </button>
            )}

            {logoUrl && confirmRemove && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-1.5">
                <span className="text-xs font-semibold text-rose-900">
                  Remove current logo?
                </span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleRemoveLogo}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                >
                  Yes, Remove
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmRemove(false)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}