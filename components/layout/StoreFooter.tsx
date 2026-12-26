"use client";

import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  Clock,
  FileBadge2,
  Info,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  Store,
} from "lucide-react";
import { getPlatformBrandingConfig } from "@/lib/config/pharmacyDisclosure";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface FooterLicenceItem {
  id: string;
  licence_number: string;
  licence_type: string | null;
}

interface StoreFooterProps {
  slug: string;
  storeName: string;
  fullAddress: string;
  phone: string;
  whatsapp: string | null;
  timings: string | null;
  licences: FooterLicenceItem[];
  emergencyPhone?: string | null;
  lastUpdatedAt: string | null;
  showPlatformBranding?: boolean | null;
}

function buildTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

function buildWhatsAppHref(whatsappNumber: string | null): string | null {
  if (!whatsappNumber) return null;
  const digits = whatsappNumber.replace(/\D/g, "");
  if (!digits) return null;
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${formatted}`;
}

function formatFooterDate(
  isoDate: string | null,
  locale: string
): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export default function StoreFooter({
  slug,
  storeName,
  fullAddress,
  phone,
  whatsapp,
  timings,
  licences,
  emergencyPhone,
  lastUpdatedAt,
  showPlatformBranding,
}: StoreFooterProps) {
  const { lang, t } = useLanguage();

  const whatsappUrl = buildWhatsAppHref(whatsapp);
  const formattedUpdatedDate = formatFooterDate(
    lastUpdatedAt,
    lang === "hi" ? "hi-IN" : "en-IN"
  );
  const currentYear = new Date().getFullYear();
  const branding = getPlatformBrandingConfig(showPlatformBranding);

  return (
    <footer className="mt-10 border-t border-slate-200 bg-white text-slate-700">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Main 3-Column Footer Grid */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Column 1: Store Name & Full Address */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
                <Store className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-slate-900">
                {storeName}
              </h2>
            </div>

            <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>{fullAddress}</span>
            </p>
          </div>

          {/* Column 2: Contact, WhatsApp, Timings & Emergency Contact */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {t.footer.contactAndTimings}
            </h3>

            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="font-medium text-slate-500">
                  {t.footer.phoneLabel}:
                </span>
                <a
                  href={buildTelHref(phone)}
                  className="font-semibold text-slate-900 transition hover:text-emerald-700"
                >
                  {phone}
                </a>
              </li>

              {whatsapp && whatsappUrl && (
                <li className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="font-medium text-slate-500">
                    {t.footer.whatsappLabel}:
                  </span>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-emerald-700 transition hover:underline"
                  >
                    {whatsapp}
                  </a>
                </li>
              )}

              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span>
                  <span className="font-medium text-slate-500">
                    {t.footer.timingsLabel}:{" "}
                  </span>
                  <span className="font-medium text-slate-800">
                    {timings ?? t.footer.timingsFallback}
                  </span>
                </span>
              </li>

              {emergencyPhone && (
                <li className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2">
                  <a
                    href={buildTelHref(emergencyPhone)}
                    className="flex items-center gap-2 text-xs font-semibold text-rose-800 hover:text-rose-900"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    <span>
                      {t.footer.emergencyLabel}: {emergencyPhone}
                    </span>
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Column 3: Drug Licence Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {t.footer.drugLicenceHeading}
            </h3>

            {licences.length === 0 ? (
              <p className="text-xs text-slate-500">
                {t.footer.noLicenceListed}
              </p>
            ) : (
              <ul className="space-y-2">
                {licences.map((lic) => (
                  <li
                    key={lic.id}
                    className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
                  >
                    <FileBadge2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">
                        {lic.licence_number}
                      </p>
                      {lic.licence_type && (
                        <p className="text-[11px] text-slate-500">
                          {lic.licence_type}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Task 6.2 (Website Disclaimer) & Task 6.3 (Medical Disclaimer) */}
        <div className="mt-7 space-y-2.5">
          <div
            role="note"
            aria-label={t.footer.disclaimerTitle}
            className="rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs leading-relaxed text-slate-600 sm:p-4"
          >
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <p>
                <span className="font-bold text-slate-800">
                  {t.footer.disclaimerTitle}:{" "}
                </span>
                {t.footer.disclaimerText}
              </p>
            </div>
          </div>

          <div
            role="note"
            aria-label={t.footer.medicalDisclaimerTitle}
            className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs leading-relaxed text-amber-950 sm:p-4"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                <span className="font-bold text-amber-900">
                  {t.footer.medicalDisclaimerTitle}:{" "}
                </span>
                {t.footer.medicalDisclaimerText}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Last Updated, Privacy Policy, Copyright & Optional Platform Branding */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-500">
          <p className="inline-flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5 text-emerald-600" />
            <span>{t.footer.websiteLastUpdated}:</span>
            <span className="font-semibold text-slate-800">
              {formattedUpdatedDate ?? t.footer.notRecorded}
            </span>
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={`/${slug}/privacy-policy`}
              className="font-semibold text-emerald-700 transition hover:underline"
            >
              {t.footer.privacyPolicyLink}
            </Link>
            <p>
              &copy; {currentYear} {storeName}. {t.footer.allRightsReserved}
            </p>
            {branding.enabled && (
              <p className="text-slate-400">
                {t.footer.poweredBy}{" "}
                {branding.companyUrl ? (
                  <a
                    href={branding.companyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-slate-600 transition hover:text-emerald-700 hover:underline"
                  >
                    {branding.companyName}
                  </a>
                ) : (
                  <span className="font-semibold text-slate-600">
                    {branding.companyName}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}