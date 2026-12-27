"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  QrCode,
  Sparkles,
} from "lucide-react";
import {
  generateStoreSlug,
  validateStoreSlug,
} from "@/lib/validation/formValidators";
import { updateStoreSlugAction } from "@/app/admin/profile/actions";

interface WebsiteUrlManagerProps {
  storeName: string;
  initialSlug: string;
  isPublished: boolean;
}

export default function WebsiteUrlManager({
  storeName,
  initialSlug,
  isPublished,
}: WebsiteUrlManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [savedSlug, setSavedSlug] = useState<string>(initialSlug);
  const [draftSlug, setDraftSlug] = useState<string>(initialSlug);
  const [copied, setCopied] = useState<boolean>(false);
  const [showWarningModal, setShowWarningModal] = useState<boolean>(false);
  const [suggestedSlug, setSuggestedSlug] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const normalizedDraft = generateStoreSlug(draftSlug);
  const hasChanged = normalizedDraft !== savedSlug;
  const validation = validateStoreSlug(normalizedDraft);

  const handleAutoGenerate = () => {
    setFeedback(null);
    setSuggestedSlug(null);
    const autoSlug = generateStoreSlug(storeName);
    setDraftSlug(autoSlug);
  };

  const handleCopyUrl = async () => {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/${savedSlug}`
        : `/${savedSlug}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API fallback ignored safely
    }
  };

  const commitSlugUpdate = (confirmedImpact: boolean) => {
    setFeedback(null);
    setSuggestedSlug(null);

    startTransition(async () => {
      const result = await updateStoreSlugAction(
        normalizedDraft,
        confirmedImpact
      );

      if (!result.ok) {
        setShowWarningModal(false);
        setFeedback({ type: "error", message: result.message });
        if (result.suggestedSlug) {
          setSuggestedSlug(result.suggestedSlug);
        }
        return;
      }

      const finalSlug = result.slug ?? normalizedDraft;
      setSavedSlug(finalSlug);
      setDraftSlug(finalSlug);
      setShowWarningModal(false);
      setFeedback({ type: "success", message: result.message });
      router.refresh();
    });
  };

  const handleRequestSave = () => {
    setFeedback(null);
    setSuggestedSlug(null);

    if (!validation.valid) {
      setFeedback({
        type: "error",
        message: validation.error ?? "Please enter a valid URL slug.",
      });
      return;
    }

    if (!hasChanged) return;

    // Warn owner before changing a published website's URL
    if (isPublished) {
      setShowWarningModal(true);
      return;
    }

    commitSlugUpdate(true);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Globe className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Website URL Management
              </h2>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isPublished
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {isPublished ? "Published Live" : "Draft"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Manage your store&apos;s unique public website link. Duplicate
              URLs are automatically blocked.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy URL</span>
              </>
            )}
          </button>

          <Link
            href={`/${savedSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
          >
            <span>Open</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium sm:text-sm ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === "error" ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <p>{feedback.message}</p>
          </div>

          {suggestedSlug && (
            <button
              type="button"
              onClick={() => {
                setDraftSlug(suggestedSlug);
                setSuggestedSlug(null);
                setFeedback(null);
              }}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 ring-1 ring-rose-300 transition hover:bg-rose-100"
            >
              Try &ldquo;{suggestedSlug}&rdquo;
            </button>
          )}
        </div>
      )}

      {/* Slug Input & Auto-Generate Controls */}
      <div className="mt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="store_slug"
            className="block text-xs font-semibold text-slate-700"
          >
            Public Store Slug
          </label>

          <button
            type="button"
            disabled={isPending}
            onClick={handleAutoGenerate}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 hover:underline disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Auto-generate from Store Name</span>
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-500/20">
            <span className="shrink-0 border-r border-slate-200 bg-slate-100/90 px-3 py-2.5 text-xs font-semibold text-slate-500 sm:text-sm">
              /
            </span>
            <input
              id="store_slug"
              type="text"
              disabled={isPending}
              value={draftSlug}
              onChange={(e) => {
                setDraftSlug(e.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder="shri-balaji-medical-store"
              className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
            />
          </div>

          <button
            type="button"
            disabled={isPending || !hasChanged || !validation.valid}
            onClick={handleRequestSave}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Updating...</span>
              </>
            ) : (
              <span>Update Website URL</span>
            )}
          </button>
        </div>

        {/* Live Normalized Preview & Validation Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-slate-500">
            Preview URL:{" "}
            <span className="font-mono font-semibold text-slate-800">
              /{normalizedDraft || "your-store-slug"}
            </span>
          </p>

          {draftSlug.trim().length > 0 && !validation.valid && (
            <p className="font-medium text-rose-600">{validation.error}</p>
          )}
        </div>

        {/* Persistent Advisory Note for Published Stores */}
        {isPublished && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs text-amber-950">
            <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p className="leading-relaxed">
              <span className="font-bold text-amber-900">Important: </span>
              Changing your published URL slug will stop previously printed{" "}
              <span className="font-semibold">QR codes</span> and old shared
              links from working. Update your QR poster immediately if you
              change this URL.
            </p>
          </div>
        )}
      </div>

      {/* Warning Confirmation Modal before changing Published Slug */}
      {showWarningModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="slug-warning-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3
                  id="slug-warning-title"
                  className="text-base font-bold text-slate-900"
                >
                  Change Published Website URL?
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  You are changing your live store URL from{" "}
                  <span className="font-mono font-bold text-slate-900">
                    /{savedSlug}
                  </span>{" "}
                  to{" "}
                  <span className="font-mono font-bold text-emerald-700">
                    /{normalizedDraft}
                  </span>
                  .
                </p>

                <ul className="mt-3 space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
                  <li>
                    • All previously printed <strong>QR code posters</strong>{" "}
                    will stop working and must be reprinted.
                  </li>
                  <li>
                    • Old links shared on{" "}
                    <strong>WhatsApp, Google Maps, or prescriptions</strong>{" "}
                    will show a Not Found page.
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setShowWarningModal(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:text-sm"
              >
                Keep Current URL
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => commitSlugUpdate(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Updating URL...</span>
                  </>
                ) : (
                  <span>Yes, Change Website URL</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}