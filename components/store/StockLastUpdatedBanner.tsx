"use client";

import { Clock, RefreshCw } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface StockLastUpdatedBannerProps {
  updatedAt: string | null;
}

function formatStockTimestamp(
  isoDate: string | null,
  locale: string
): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;

  const parts = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).formatToParts(parsed);

  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  const day = getPart("day");
  const month = getPart("month");
  const year = getPart("year");
  const hour = getPart("hour");
  const minute = getPart("minute");
  const dayPeriod = getPart("dayPeriod").toUpperCase();

  return `${day} ${month} ${year}, ${hour}:${minute} ${dayPeriod}`;
}

export default function StockLastUpdatedBanner({
  updatedAt,
}: StockLastUpdatedBannerProps) {
  const { lang, t } = useLanguage();
  const formattedTime = formatStockTimestamp(
    updatedAt,
    lang === "hi" ? "hi-IN" : "en-IN"
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-emerald-950 shadow-2xs sm:px-5"
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
          <Clock className="h-4 w-4" />
        </div>
        <p className="text-xs sm:text-sm">
          <span className="font-semibold text-emerald-900">
            {t.stockUpdatedBanner.label}:{" "}
          </span>
          <span className="font-bold text-emerald-950">
            {formattedTime ?? t.stockUpdatedBanner.notUpdatedYet}
          </span>
        </p>
      </div>

      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <RefreshCw className="h-3 w-3" />
        {t.stockUpdatedBanner.liveBadge}
      </span>
    </div>
  );
}