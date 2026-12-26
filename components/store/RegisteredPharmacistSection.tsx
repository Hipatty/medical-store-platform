"use client";

import Image from "next/image";
import { Award, BadgeCheck, Building2, UserRound } from "lucide-react";
import type { Pharmacist } from "@/types/store";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface RegisteredPharmacistSectionProps {
  pharmacists: Pharmacist[];
}

export default function RegisteredPharmacistSection({
  pharmacists,
}: RegisteredPharmacistSectionProps) {
  const { t } = useLanguage();

  const countLabel =
    pharmacists.length === 1
      ? t.pharmacistsSection.countSingle
      : `${pharmacists.length} ${t.pharmacistsSection.countMultiple}`;

  return (
    <section
      id="pharmacists"
      aria-labelledby="registered-pharmacist-heading"
      className="medical-card scroll-mt-24 p-6"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-blue-200/70">
            <UserRound className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="registered-pharmacist-heading"
              className="text-lg font-bold text-slate-900 sm:text-xl"
            >
              {t.pharmacistsSection.heading}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {t.pharmacistsSection.subheading}
            </p>
          </div>
        </div>

        {pharmacists.length > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-600/20">
            <UserRound className="h-3.5 w-3.5" />
            {countLabel}
          </span>
        )}
      </div>

      {/* Empty State */}
      {pharmacists.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
          <p className="text-sm text-slate-600">
            {t.pharmacistsSection.emptyState}
          </p>
        </div>
      ) : (
        /* Pharmacist Cards Grid */
        <div
          className={`mt-5 grid grid-cols-1 gap-4 ${
            pharmacists.length > 1 ? "md:grid-cols-2" : ""
          }`}
        >
          {pharmacists.map((pharmacist) => {
            const hasCouncilName = Boolean(
              pharmacist.council_name &&
                pharmacist.council_name.trim().length > 0
            );
            const isVerified = pharmacist.is_verified === true;
            const canShowPhoto =
              Boolean(pharmacist.photo_url) &&
              pharmacist.photo_consent !== false;

            return (
              <article
                key={pharmacist.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 transition hover:border-blue-200 hover:bg-white sm:flex-row sm:items-start sm:p-5"
              >
                {/* Pharmacist Photo (only published with permission) */}
                <div className="shrink-0">
                  {canShowPhoto && pharmacist.photo_url ? (
                    <Image
                      src={pharmacist.photo_url}
                      alt={pharmacist.pharmacist_name}
                      width={88}
                      height={88}
                      sizes="88px"
                      className="h-22 w-22 rounded-xl border border-slate-200 object-cover shadow-xs"
                    />
                  ) : (
                    <div className="flex h-22 w-22 items-center justify-center rounded-xl border border-blue-100 bg-blue-50/80 text-blue-600">
                      <UserRound className="h-10 w-10" />
                    </div>
                  )}
                </div>

                {/* Pharmacist Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                      {pharmacist.pharmacist_name}
                    </h3>

                    {isVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        <BadgeCheck className="h-3 w-3" />
                        {t.pharmacistsSection.verifiedBadge}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-300/60">
                        {t.pharmacistsSection.unverifiedLabel}
                      </span>
                    )}
                  </div>

                  {/* Registration Number */}
                  <div className="mt-3 rounded-lg border border-slate-200/80 bg-white px-3 py-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <Award className="h-3.5 w-3.5 text-blue-600" />
                      <span>{t.pharmacistsSection.registrationNumber}</span>
                    </p>
                    <p className="mt-0.5 break-all font-mono text-sm font-bold tracking-wide text-slate-900">
                      {pharmacist.registration_number}
                    </p>
                  </div>

                  {/* Council Name (where applicable) */}
                  {hasCouncilName && (
                    <div className="mt-3 flex items-start gap-2 text-sm">
                      <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500">
                          {t.pharmacistsSection.councilName}
                        </p>
                        <p className="font-medium text-slate-800">
                          {pharmacist.council_name}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}