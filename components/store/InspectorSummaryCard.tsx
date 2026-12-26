"use client";

import {
  Building2,
  ClipboardCheck,
  FileBadge2,
  Printer,
  UserRound,
} from "lucide-react";
import type { Pharmacist, StoreLicence } from "@/types/store";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface InspectorSummaryCardProps {
  storeName: string;
  licensedAddress: string;
  licences: StoreLicence[];
  pharmacists: Pharmacist[];
}

export default function InspectorSummaryCard({
  storeName,
  licensedAddress,
  licences,
  pharmacists,
}: InspectorSummaryCardProps) {
  const { t } = useLanguage();

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <section
      aria-labelledby="inspector-summary-heading"
      className="rounded-2xl border border-slate-300/90 bg-white p-5 shadow-xs sm:p-6"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-700">
            <ClipboardCheck className="h-3.5 w-3.5 text-emerald-700" />
            {t.inspectorSummary.badge}
          </span>
          <h2
            id="inspector-summary-heading"
            className="mt-2 text-lg font-bold text-slate-900 sm:text-xl"
          >
            {t.inspectorSummary.heading}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {t.inspectorSummary.subheading}
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 print:hidden"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>{t.inspectorSummary.printButton}</span>
        </button>
      </div>

      {/* Direct Open Grid — Zero Hidden Tabs */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* 1. Licensed Premises */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <Building2 className="h-3.5 w-3.5 text-slate-600" />
            <span>{t.inspectorSummary.licensedPremises}</span>
          </p>
          <p className="mt-1.5 text-sm font-bold text-slate-900">{storeName}</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-700">
            {licensedAddress}
          </p>
        </div>

        {/* 2. Drug Licence Numbers */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <FileBadge2 className="h-3.5 w-3.5 text-emerald-700" />
            <span>{t.inspectorSummary.drugLicences}</span>
          </p>

          {licences.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              {t.inspectorSummary.notListed}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {licences.map((licence) => (
                <li
                  key={licence.id}
                  className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5"
                >
                  <p className="font-mono text-xs font-bold text-slate-900 break-all">
                    {licence.licence_number}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {licence.licence_type} • {licence.licence_holder_name}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 3. Registered Pharmacists */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <UserRound className="h-3.5 w-3.5 text-blue-700" />
            <span>{t.inspectorSummary.registeredPharmacists}</span>
          </p>

          {pharmacists.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              {t.inspectorSummary.notListed}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {pharmacists.map((pharmacist) => (
                <li
                  key={pharmacist.id}
                  className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5"
                >
                  <p className="text-xs font-bold text-slate-900">
                    {pharmacist.pharmacist_name}
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-slate-700 break-all">
                    {pharmacist.registration_number}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}