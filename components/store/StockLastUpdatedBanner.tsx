"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Clock, RefreshCw } from "lucide-react";
import {
  getStockOutdatedThresholdDays,
  isStockOutdated,
} from "@/lib/config/pharmacyDisclosure";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface StockLastUpdatedBannerProps {
  updatedAt: string | null;
  outdatedThresholdDays?: number;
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
  outdatedThresholdDays,
}: StockLastUpdatedBannerProps) {
  const { lang, t } = useLanguage();
  const thresholdDays =
    outdatedThresholdDays ?? getStockOutdatedThresholdDays();

  const [outdated, setOutdated] = useState<boolean>(false);

  useEffect(() => {
    setOutdated(isStockOutdated(updatedAt, thresholdDays));
  }, [updatedAt, thresholdDays]);

  const formattedTime = formatStockTimestamp(
    updatedAt,
    lang === "hi" ? "hi-IN" : "en-IN"
  );

  return (
    <div
      role={outdated ? "alert" : "status"}
      aria-live="polite"
      className={`rounded-xl border px-4 py-3 shadow-2xs sm:px-5 ${
        outdated
          ? "border-amber-300 bg-amber-50 text-amber-950"
          : "border-emerald-200 bg-emerald-50/90 text-emerald-950"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white ${
              outdated ? "bg-amber-600" : "bg-emerald-600"
            }`}
          >
            {outdated ? (
              <AlertTriangle className="h-4 w-4" />
            ) : (
              <Clock className="h-4 w-4" />
            )}
          </div>
          <p className="text-xs sm:text-sm">
            <span
              className={`font-semibold ${
                outdated ? "text-amber-900" : "text-emerald-900"
              }`}
            >
              {t.stockUpdatedBanner.label}:{" "}
            </span>
            <span
              className={`font-bold ${
                outdated ? "text-amber-950" : "text-emerald-950"
              }`}
            >
              {formattedTime ?? t.stockUpdatedBanner.notUpdatedYet}
            </span>
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
            outdated
              ? "text-amber-800 ring-amber-600/25"
              : "text-emerald-700 ring-emerald-600/20"
          }`}
        >
          {outdated ? (
            <>
              <AlertTriangle className="h-3 w-3" />
              {t.stockUpdatedBanner.outdatedBadge}
            </>
          ) : (
            <>
              <RefreshCw className="h-3 w-3" />
              {t.stockUpdatedBanner.liveBadge}
            </>
          )}
        </span>
      </div>

      {/* Task 5.7: Outdated Stock Warning */}
      {outdated && (
        <div className="mt-2.5 flex items-start gap-2 border-t border-amber-200/80 pt-2.5 text-xs font-medium text-amber-900 sm:text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>{t.stockUpdatedBanner.outdatedWarning}</p>
        </div>
      )}
    </div>
  );
}