"use client";

import { MessageCircle, Navigation, Phone } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface StoreQuickActionsProps {
  storeName: string;
  phone: string;
  whatsapp?: string | null;
  googleMapsUrl?: string | null;
  fullAddress: string;
}

function buildWhatsAppHref(rawNumber: string, storeName: string): string {
  const digits = rawNumber.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const message = encodeURIComponent(
    `Hello ${storeName}, I would like to enquire about medicine availability.`
  );
  return `https://wa.me/${normalized}?text=${message}`;
}

function buildDirectionsHref(
  googleMapsUrl: string | null | undefined,
  storeName: string,
  fullAddress: string
): string {
  if (googleMapsUrl && googleMapsUrl.trim().length > 0) {
    return googleMapsUrl.trim();
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${storeName}, ${fullAddress}`
  )}`;
}

export default function StoreQuickActions({
  storeName,
  phone,
  whatsapp,
  googleMapsUrl,
  fullAddress,
}: StoreQuickActionsProps) {
  const { t } = useLanguage();
  const cleanPhone = phone.replace(/\s+/g, "");
  const hasWhatsApp = Boolean(whatsapp && whatsapp.trim().length > 0);
  const directionsHref = buildDirectionsHref(
    googleMapsUrl,
    storeName,
    fullAddress
  );

  return (
    <section aria-label="Quick actions" className="w-full">
      <div
        className={`grid grid-cols-1 gap-3 ${
          hasWhatsApp ? "sm:grid-cols-3" : "sm:grid-cols-2"
        }`}
      >
        {/* 1. Call Now */}
        <a
          href={`tel:${cleanPhone}`}
          className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
        >
          <Phone className="h-4 w-4 shrink-0" />
          <span>{t.quickActions.callNow}</span>
        </a>

        {/* 2. WhatsApp */}
        {hasWhatsApp && whatsapp && (
          <a
            href={buildWhatsAppHref(whatsapp, storeName)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-green-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 active:scale-[0.99]"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>{t.quickActions.whatsapp}</span>
          </a>
        )}

        {/* 3. Get Directions */}
        <a
          href={directionsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 active:scale-[0.99]"
        >
          <Navigation className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{t.quickActions.getDirections}</span>
        </a>
      </div>
    </section>
  );
}