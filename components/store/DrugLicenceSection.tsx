"use client";

import {
  Calendar,
  CheckCircle2,
  FileBadge2,
  FileText,
  MapPin,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import type { StoreLicence } from "@/types/store";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface DrugLicenceSectionProps {
  licences: StoreLicence[];
  licensedAddress: string;
}

function formatDate(dateValue?: string | null): string | null {
  if (!dateValue) return null;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return dateValue;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function DrugLicenceSection({
  licences,
  licensedAddress,
}: DrugLicenceSectionProps) {
  const { t } = useLanguage();

  const countLabel =
    licences.length === 1
      ? t.licencesSection.licenceCountSingle
      : `${licences.length} ${t.licencesSection.licenceCountMultiple}`;

  return (
    <section
      id="licences"
      aria-labelledby="drug-licence-heading"
      className="medical-card scroll-mt-24 p-6"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
            <FileBadge2 className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="drug-licence-heading"
              className="text-lg font-bold text-slate-900 sm:text-xl"
            >
              {t.licencesSection.heading}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {t.licencesSection.subheading}
            </p>
          </div>
        </div>

        {licences.length > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            <FileBadge2 className="h-3.5 w-3.5" />
            {countLabel}
          </span>
        )}
      </div>

      {/* Empty State */}
      {licences.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
          <p className="text-sm text-slate-600">
            {t.licencesSection.emptyState}
          </p>
        </div>
      ) : (
        /* Multiple Licences Grid */
        <div
          className={`mt-5 grid grid-cols-1 gap-4 ${
            licences.length > 1 ? "md:grid-cols-2" : ""
          }`}
        >
          {licences.map((licence) => {
            const issueDate = formatDate(licence.issue_date);
            const isVerified = licence.is_verified === true;

            return (
              <article
                key={licence.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 transition hover:border-emerald-200 hover:bg-white sm:p-5"
              >
                <div>
                  {/* Top Row: Licence Form / Type + Verification Status */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-600/20">
                      <FileBadge2 className="h-3.5 w-3.5" />
                      {licence.licence_type}
                    </span>

                    {isVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        <ShieldCheck className="h-3 w-3" />
                        {t.licencesSection.verifiedBadge}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-300/60">
                        {t.licencesSection.unverifiedLabel}
                      </span>
                    )}
                  </div>

                  {/* Drug Licence Number */}
                  <div className="mt-4 rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {t.licencesSection.licenceNumber}
                    </p>
                    <p className="mt-0.5 break-all font-mono text-sm font-bold tracking-wide text-slate-900 sm:text-base">
                      {licence.licence_number}
                    </p>
                  </div>

                  {/* Details List */}
                  <dl className="mt-4 space-y-3 text-sm">
                    {/* Licence Holder Name */}
                    <div className="flex items-start gap-2.5">
                      <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div className="min-w-0">
                        <dt className="text-xs font-medium text-slate-500">
                          {t.licencesSection.licenceHolder}
                        </dt>
                        <dd className="font-semibold text-slate-900">
                          {licence.licence_holder_name}
                        </dd>
                      </div>
                    </div>

                    {/* Licensed Store Address */}
                    <div className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <div className="min-w-0">
                        <dt className="text-xs font-medium text-slate-500">
                          {t.licencesSection.licensedAddress}
                        </dt>
                        <dd className="leading-relaxed text-slate-700">
                          {licensedAddress}
                        </dd>
                      </div>
                    </div>

                    {/* Issue Date */}
                    {issueDate && (
                      <div className="flex items-start gap-2.5">
                        <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <div className="min-w-0">
                          <dt className="text-xs font-medium text-slate-500">
                            {t.licencesSection.issueDate}
                          </dt>
                          <dd className="font-medium text-slate-800">
                            {issueDate}
                          </dd>
                        </div>
                      </div>
                    )}

                    {/* Validity Details */}
                    {licence.validity_details && (
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <div className="min-w-0">
                          <dt className="text-xs font-medium text-slate-500">
                            {t.licencesSection.validityDetails}
                          </dt>
                          <dd className="text-slate-700">
                            {licence.validity_details}
                          </dd>
                        </div>
                      </div>
                    )}

                    {/* Retention Details */}
                    {licence.retention_details && (
                      <div className="flex items-start gap-2.5 rounded-lg bg-slate-100/80 px-3 py-2 text-xs text-slate-600">
                        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                        <div>
                          <span className="font-semibold text-slate-700">
                            {t.licencesSection.retentionDetails}:{" "}
                          </span>
                          {licence.retention_details}
                        </div>
                      </div>
                    )}
                  </dl>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}