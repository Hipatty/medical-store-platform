"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Upload,
  UserRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { optimizePharmacistPhoto } from "@/lib/utils/imageOptimizer";

interface PharmacistPhotoManagerProps {
  storeId: string;
  pharmacistId: string;
  pharmacistName: string;
  currentPhotoUrl: string | null;
  initialConsent?: boolean;
  bucketName?: string;
  onPhotoUpdated?: (newPhotoUrl: string, consentGranted: boolean) => void;
}

export default function PharmacistPhotoManager({
  storeId,
  pharmacistId,
  pharmacistName,
  currentPhotoUrl,
  initialConsent = false,
  bucketName = "store-assets",
  onPhotoUpdated,
}: PharmacistPhotoManagerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [photoUrl, setPhotoUrl] = useState<string | null>(currentPhotoUrl);
  const [hasConsent, setHasConsent] = useState<boolean>(initialConsent);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSelectClick = () => {
    if (!hasConsent) {
      setErrorMessage(
        "Please confirm pharmacist permission before uploading or replacing the photo."
      );
      return;
    }
    setErrorMessage(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!hasConsent) {
      setErrorMessage(
        "Pharmacist permission is required before publishing the photo."
      );
      event.target.value = "";
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      // 1. Optimize & compress image on client (max 400px, WebP)
      const optimized = await optimizePharmacistPhoto(file, 400, 0.82);

      // 2. Upload to Supabase Storage (upsert replaces existing path cleanly)
      const supabase = createClient();
      const storagePath = `stores/${storeId}/pharmacists/${pharmacistId}/${optimized.fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(storagePath, optimized.blob, {
          contentType: optimized.contentType,
          cacheControl: "31536000",
          upsert: true,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      // 3. Get public URL
      const { data: publicUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(storagePath);

      const newPublicUrl = publicUrlData.publicUrl;

      // 4. Update pharmacist record in Supabase
      const { error: dbError } = await supabase
        .from("pharmacists")
        .update({ photo_url: newPublicUrl })
        .eq("id", pharmacistId)
        .eq("store_id", storeId);

      if (dbError) {
        throw new Error(dbError.message);
      }

      setPhotoUrl(newPublicUrl);
      setStatusMessage(
        `Photo updated & optimized (${optimized.originalSizeKB} KB → ${optimized.optimizedSizeKB} KB).`
      );
      onPhotoUpdated?.(newPublicUrl, hasConsent);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to upload photo.";
      setErrorMessage(message);
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* Current Photo Preview */}
        <div className="shrink-0">
          {photoUrl ? (
            <Image
              src={photoUrl}
              alt={pharmacistName}
              width={88}
              height={88}
              sizes="88px"
              className="h-22 w-22 rounded-xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-22 w-22 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
              <UserRound className="h-9 w-9" />
            </div>
          )}
        </div>

        {/* Controls & Permission */}
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Pharmacist Photo Management
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              JPG, PNG, or WebP (max 5 MB). Automatically resized &amp;
              optimized for fast mobile loading.
            </p>
          </div>

          {/* Mandatory Permission Checkbox */}
          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={hasConsent}
              onChange={(e) => {
                setHasConsent(e.target.checked);
                if (e.target.checked) setErrorMessage(null);
              }}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span className="leading-relaxed">
              <strong className="inline-flex items-center gap-1 font-semibold text-slate-900">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Pharmacist Permission:
              </strong>{" "}
              I confirm that <strong>{pharmacistName}</strong> has given
              permission to publish this photo on the store&apos;s public
              website.
            </span>
          </label>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Upload / Replace Button */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSelectClick}
              disabled={isUploading || !hasConsent}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Optimizing &amp; Uploading...</span>
                </>
              ) : photoUrl ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Replace Photo</span>
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Photo</span>
                </>
              )}
            </button>
          </div>

          {/* Success Message */}
          {statusMessage && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{statusMessage}</span>
            </p>
          )}

          {/* Error Message */}
          {errorMessage && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errorMessage}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}