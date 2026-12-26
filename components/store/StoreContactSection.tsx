"use client";

import {
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
} from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface StoreContactSectionProps {
  storeName: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  phone: string;
  whatsapp?: string | null;
  timings?: string | null;
  googleMapsUrl?: string | null;
}

function formatWhatsAppLink(rawNumber: string, storeName: string): string {
  const digits = rawNumber.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const message = encodeURIComponent(
    `Hello ${storeName}, I would like to enquire about medicine availability.`
  );
  return `https://wa.me/${normalized}?text=${message}`;
}

function buildMapsUrl(
  googleMapsUrl: string | null | undefined,
  fullAddress: string
): string {
  if (googleMapsUrl && googleMapsUrl.trim().length > 0) {
    return googleMapsUrl.trim();
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    fullAddress
  )}`;
}

export default function StoreContactSection({
  storeName,
  address,
  city,
  district,
  state,
  pincode,
  phone,
  whatsapp,
  timings,
  googleMapsUrl,
}: StoreContactSectionProps) {
  const { t } = useLanguage();
  const fullAddress = `${address}, ${city}, ${district}, ${state} - ${pincode}`;
  const cleanPhone = phone.replace(/\s+/g, "");
  const mapsHref = buildMapsUrl(googleMapsUrl, `${storeName}, ${fullAddress}`);
  const hasWhatsApp = Boolean(whatsapp && whatsapp.trim().length > 0);

  return (
    <section
      id="contact"
      aria-labelledby="store-contact-heading"
      className="medical-card scroll-mt-24 p-6"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2
            id="store-contact-heading"
            className="text-lg font-bold text-slate-900 sm:text-xl"
          >
            {t.contactSection.heading}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {t.contactSection.subheading}
          </p>
        </div>

        <a
          href={mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
        >
          <Navigation className="h-3.5 w-3.5" />
          {t.contactSection.getDirections}
        </a>
      </div>

      {/* Contact Details Grid */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 1. Full Licensed Address */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t.contactSection.fullLicensedAddress}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-800">
                {fullAddress}
              </p>
            </div>
          </div>
        </div>

        {/* 2. Store Timings */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100/80 text-blue-700">
              <Clock className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t.contactSection.storeTimings}
              </p>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                {timings && timings.trim().length > 0
                  ? timings
                  : t.contactSection.timingsFallback}
              </p>
            </div>
          </div>
        </div>

        {/* 3. Phone Number */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100/80 text-emerald-700">
                <Phone className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t.contactSection.phoneNumber}
                </p>
                <a
                  href={`tel:${cleanPhone}`}
                  className="mt-0.5 block truncate text-sm font-semibold text-slate-900 hover:text-emerald-700"
                >
                  {phone}
                </a>
              </div>
            </div>
            <a
              href={`tel:${cleanPhone}`}
              className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              {t.contactSection.callNow}
            </a>
          </div>
        </div>

        {/* 4. WhatsApp Number */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-100/80 text-green-700">
                <MessageCircle className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t.contactSection.whatsapp}
                </p>
                {hasWhatsApp ? (
                  <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                    {whatsapp}
                  </p>
                ) : (
                  <p className="mt-0.5 text-sm text-slate-500">
                    {t.contactSection.notAvailable}
                  </p>
                )}
              </div>
            </div>

            {hasWhatsApp && whatsapp && (
              <a
                href={formatWhatsAppLink(whatsapp, storeName)}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-green-700"
              >
                {t.contactSection.chat}
              </a>
            )}
          </div>
        </div>
      </div>

      {/* 5. Google Maps Location Bar */}
      <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Navigation className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {t.contactSection.googleMapsLocation}
            </p>
            <p className="text-xs text-slate-500">
              {t.contactSection.googleMapsSubtext}
            </p>
          </div>
        </div>

        <a
          href={mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 sm:w-auto"
        >
          <span>{t.contactSection.openInGoogleMaps}</span>
          <ExternalLink className="h-4 w-4 text-slate-500" />
        </a>
      </div>
    </section>
  );
}