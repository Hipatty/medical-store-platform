"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { getPharmacyDisclosurePolicy } from "@/lib/config/pharmacyDisclosure";
import { updateHospitalPharmacyModeAction } from "@/app/admin/profile/actions";

interface HospitalPharmacyModeCardProps {
  initialEnabled: boolean;
}

export default function HospitalPharmacyModeCard({
  initialEnabled,
}: HospitalPharmacyModeCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [enabled, setEnabled] = useState<boolean>(initialEnabled);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const policy = getPharmacyDisclosurePolicy(enabled);

  const handleToggle = () => {
    const nextValue = !enabled;
    setFeedback(null);

    startTransition(async () => {
      const result = await updateHospitalPharmacyModeAction(nextValue);

      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setEnabled(nextValue);
      setFeedback({ type: "success", message: result.message });
      router.refresh();
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
      {/* Header & ON/OFF Switch */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Hospital Pharmacy Mode
              </h2>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  enabled
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {enabled ? "ON — Hospital Mode" : "OFF — Retail Mode"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Enable this only if your pharmacy operates inside or in
              affiliation with a hospital.
            </p>
          </div>
        </div>

        {/* Accessible ON/OFF Toggle Button */}
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Toggle Hospital Pharmacy Mode"
          disabled={isPending}
          onClick={handleToggle}
          className={`inline-flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
            enabled
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
          }`}
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          ) : (
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                enabled ? "bg-emerald-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-2xs transition-transform ${
                  enabled ? "translate-x-4.5" : "translate-x-1"
                }`}
              />
            </span>
          )}
          <span>{enabled ? "Turn OFF" : "Turn ON"}</span>
        </button>
      </div>

      {/* Feedback Banner */}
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

      {/* Active Disclosure Rules Summary */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs">
          <p className="flex items-center gap-1.5 font-bold text-slate-800">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Active Public Price &amp; Info Fields</span>
          </p>
          <ul className="mt-2 space-y-1 text-slate-600">
            <li>
              • Mode:{" "}
              <span className="font-semibold text-slate-900">
                {policy.mode === "hospital"
                  ? "Hospital Pharmacy Disclosure"
                  : "Standard Retail Disclosure"}
              </span>
            </li>
            <li>
              • Price Fields:{" "}
              <span className="font-semibold text-slate-900">
                {policy.showPtr ? "PTR, PTC & Applicable MRP" : "PTC & MRP"}
              </span>
            </li>
            <li>
              • Manufacturer Disclosure:{" "}
              <span className="font-semibold text-slate-900">
                {policy.showManufacturerMandatory
                  ? "Mandatory (Hospital Norm)"
                  : "Standard"}
              </span>
            </li>
          </ul>
        </div>

        {/* Non-Bypassable Regulatory Compliance Notice */}
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs text-amber-950">
          <p className="flex items-center gap-1.5 font-bold text-amber-900">
            <Lock className="h-4 w-4 text-amber-700" />
            <span>Mandatory Regulatory Disclosures Locked</span>
          </p>
          <p className="mt-1.5 leading-relaxed text-amber-900/90">
            Switching Hospital Pharmacy Mode only adjusts hospital-specific
            badges and price columns (PTR/PTC/MRP). Statutory disclosures—Drug
            Licences, Registered Pharmacist details, Stock Status, and Legal
            Disclaimers—remain publicly visible and cannot be bypassed.
          </p>
        </div>
      </div>
    </section>
  );
}