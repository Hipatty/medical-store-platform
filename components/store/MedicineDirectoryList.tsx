"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Filter,
  FlaskConical,
  Hospital,
  MessageCircle,
  Package,
  PawPrint,
  Phone,
  Pill,
  RotateCcw,
  Search,
  Tag,
  X,
  XCircle,
} from "lucide-react";
import type {
  MedicineCategory,
  PublicMedicine,
  StockStatus,
} from "@/types/medicine";
import { getPharmacyDisclosurePolicy } from "@/lib/config/pharmacyDisclosure";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface MedicineDirectoryListProps {
  medicines: PublicMedicine[];
  storeName: string;
  storePhone: string;
  storeWhatsapp: string | null;
  isHospitalPharmacy: boolean;
}

type StockFilter = "all" | StockStatus;
type CategoryFilter = "all" | MedicineCategory;
type DosageFilter =
  | "all"
  | "tablet"
  | "capsule"
  | "syrup"
  | "injection"
  | "other";

const PRIMARY_DOSAGE_KEYWORDS = [
  "tablet",
  "capsule",
  "syrup",
  "injection",
] as const;

function matchesDosageFilter(
  dosageForm: string | null,
  filter: DosageFilter
): boolean {
  if (filter === "all") return true;

  const normalized = (dosageForm ?? "").trim().toLowerCase();

  if (filter === "other") {
    if (!normalized) return true;
    return !PRIMARY_DOSAGE_KEYWORDS.some((keyword) =>
      normalized.includes(keyword)
    );
  }

  return normalized.includes(filter);
}

function formatPrice(value: number | null | undefined): string | null {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  return `₹${Number(value).toFixed(2)}`;
}

function buildTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return `tel:${cleaned}`;
}

function buildWhatsAppHref(
  whatsappNumber: string | null,
  message: string
): string | null {
  if (!whatsappNumber) return null;
  const digits = whatsappNumber.replace(/\D/g, "");
  if (!digits) return null;
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`;
}

export default function MedicineDirectoryList({
  medicines,
  storeName,
  storePhone,
  storeWhatsapp,
  isHospitalPharmacy,
}: MedicineDirectoryListProps) {
  const { t } = useLanguage();
  const disclosurePolicy = getPharmacyDisclosurePolicy(isHospitalPharmacy);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [dosageFilter, setDosageFilter] = useState<DosageFilter>("all");

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const hasActiveFilters =
    normalizedQuery.length > 0 ||
    stockFilter !== "all" ||
    categoryFilter !== "all" ||
    dosageFilter !== "all";

  const handleResetAll = () => {
    setSearchQuery("");
    setStockFilter("all");
    setCategoryFilter("all");
    setDosageFilter("all");
  };

  // Task 5.3 (Search) + Task 5.4 (Filters)
  const filteredMedicines = useMemo(() => {
    return medicines.filter((med: PublicMedicine) => {
      if (normalizedQuery) {
        const brand = med.brand_name.toLowerCase();
        const genericSalt = med.generic_name.toLowerCase();
        const manufacturer = (med.manufacturer ?? "").toLowerCase();

        const matchesSearch =
          brand.includes(normalizedQuery) ||
          genericSalt.includes(normalizedQuery) ||
          manufacturer.includes(normalizedQuery);

        if (!matchesSearch) return false;
      }

      if (stockFilter !== "all" && med.stock_status !== stockFilter) {
        return false;
      }

      if (categoryFilter !== "all" && med.category !== categoryFilter) {
        return false;
      }

      if (!matchesDosageFilter(med.dosage_form, dosageFilter)) {
        return false;
      }

      return true;
    });
  }, [medicines, normalizedQuery, stockFilter, categoryFilter, dosageFilter]);

  const stockBadgeMap: Record<
    StockStatus,
    { label: string; classes: string; isInStock: boolean }
  > = {
    "In Stock": {
      label: t.medicinesDirectory.stockInStock,
      classes: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
      isInStock: true,
    },
    "Out of Stock": {
      label: t.medicinesDirectory.stockOutOfStock,
      classes: "bg-rose-50 text-rose-700 ring-rose-600/20",
      isInStock: false,
    },
  };

  const stockOptions: { value: StockFilter; label: string }[] = [
    { value: "all", label: t.medicinesDirectory.filterAll },
    { value: "In Stock", label: t.medicinesDirectory.filterInStockOnly },
    { value: "Out of Stock", label: t.medicinesDirectory.filterOutOfStock },
  ];

  const categoryOptions: { value: CategoryFilter; label: string }[] = [
    { value: "all", label: t.medicinesDirectory.filterAll },
    { value: "Human", label: t.medicinesDirectory.filterHumanMedicines },
    {
      value: "Veterinary",
      label: t.medicinesDirectory.filterVeterinaryMedicines,
    },
  ];

  const dosageOptions: { value: DosageFilter; label: string }[] = [
    { value: "all", label: t.medicinesDirectory.filterAll },
    { value: "tablet", label: t.medicinesDirectory.filterTablet },
    { value: "capsule", label: t.medicinesDirectory.filterCapsule },
    { value: "syrup", label: t.medicinesDirectory.filterSyrup },
    { value: "injection", label: t.medicinesDirectory.filterInjection },
    { value: "other", label: t.medicinesDirectory.filterOtherDosage },
  ];

  const countLabel =
    medicines.length === 1
      ? t.medicinesDirectory.totalListedSingle
      : `${medicines.length} ${t.medicinesDirectory.totalListedMultiple}`;

  const generalWhatsAppUrl = buildWhatsAppHref(
    storeWhatsapp,
    searchQuery.trim()
      ? `Hello ${storeName}, is "${searchQuery.trim()}" currently available in stock?`
      : `Hello ${storeName}, I would like to check medicine availability.`
  );

  return (
    <section
      aria-labelledby="medicine-directory-heading"
      className="medical-card p-4 sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
            <Pill className="h-5 w-5" />
          </div>
          <div>
            <h1
              id="medicine-directory-heading"
              className="text-lg font-bold text-slate-900 sm:text-xl"
            >
              {t.medicinesDirectory.heading}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              {t.medicinesDirectory.subheading}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          <Package className="h-3.5 w-3.5 text-emerald-700" />
          {countLabel}
        </span>
      </div>

      {/* Task 5.6: Hospital Pharmacy Mode Mandatory Disclosure Banner */}
      {disclosurePolicy.mode === "hospital" && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-blue-950">
          <Hospital className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-blue-900">
              {t.medicinesDirectory.hospitalModeBadge}
            </p>
            <p className="mt-0.5 text-blue-800">
              {t.medicinesDirectory.hospitalModeNotice}
            </p>
          </div>
        </div>
      )}

      {/* Task 5.3 (Search) + Task 5.4 (Filters) Controls */}
      {medicines.length > 0 && (
        <div className="mt-4 space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.medicinesDirectory.searchPlaceholder}
              aria-label={t.medicinesDirectory.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={t.medicinesDirectory.clearSearch}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filter Panel */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Filter className="h-3.5 w-3.5 text-emerald-700" />
                {t.medicinesDirectory.filtersLabel}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                >
                  <RotateCcw className="h-3 w-3" />
                  {t.medicinesDirectory.resetFilters}
                </button>
              )}
            </div>

            <div className="space-y-3">
              {/* Stock Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {t.medicinesDirectory.filterStockLabel}:
                </span>
                {stockOptions.map((opt) => {
                  const isActive = stockFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStockFilter(opt.value)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        isActive
                          ? "bg-emerald-600 text-white shadow-2xs"
                          : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:text-emerald-700"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Category Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {t.medicinesDirectory.filterCategoryLabel}:
                </span>
                {categoryOptions.map((opt) => {
                  const isActive = categoryFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCategoryFilter(opt.value)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        isActive
                          ? "bg-teal-600 text-white shadow-2xs"
                          : "border border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:text-teal-700"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Dosage Form Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {t.medicinesDirectory.filterDosageLabel}:
                </span>
                {dosageOptions.map((opt) => {
                  const isActive = dosageFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDosageFilter(opt.value)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        isActive
                          ? "bg-blue-600 text-white shadow-2xs"
                          : "border border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active Results Counter */}
          {hasActiveFilters && (
            <p className="text-xs text-slate-500">
              {t.medicinesDirectory.showingMatches}{" "}
              <span className="font-semibold text-slate-800">
                {filteredMedicines.length}
              </span>{" "}
              {t.medicinesDirectory.ofTotal}{" "}
              <span className="font-semibold text-slate-800">
                {medicines.length}
              </span>
            </p>
          )}
        </div>
      )}

      {/* Empty Store State */}
      {medicines.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
          <Pill className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-600">
            {t.medicinesDirectory.emptyState}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <a
              href={buildTelHref(storePhone)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <Phone className="h-3.5 w-3.5" />
              {t.medicinesDirectory.callToCheck}
            </a>
            {generalWhatsAppUrl && (
              <a
                href={generalWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {t.medicinesDirectory.whatsappToCheck}
              </a>
            )}
          </div>
        </div>
      ) : filteredMedicines.length === 0 ? (
        /* No Search / Filter Matches State + Direct Store Contact */
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
          <Search className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            {t.medicinesDirectory.noSearchResults}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {t.medicinesDirectory.contactForUnlisted}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.medicinesDirectory.resetFilters}
            </button>

            <a
              href={buildTelHref(storePhone)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <Phone className="h-3.5 w-3.5" />
              {t.medicinesDirectory.callToCheck}
            </a>

            {generalWhatsAppUrl && (
              <a
                href={generalWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {t.medicinesDirectory.whatsappToCheck}
              </a>
            )}
          </div>
        </div>
      ) : (
        /* Task 5.8: Desktop Responsive Table + Mobile Compact Cards */
        <div className="mt-5">
          {/* Desktop View: Responsive Table (lg and above) */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200/90 lg:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  <th scope="col" className="px-4 py-3">
                    {t.medicinesDirectory.colMedicine}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    {t.medicinesDirectory.colDetails}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    {t.medicinesDirectory.colStock}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    {t.medicinesDirectory.colPrice}
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    {t.medicinesDirectory.colContact}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredMedicines.map((med) => {
                  const stockInfo =
                    stockBadgeMap[med.stock_status] ??
                    stockBadgeMap["In Stock"];
                  const isVeterinary = med.category === "Veterinary";

                  const ptrFormatted = formatPrice(med.ptr);
                  const ptcFormatted = formatPrice(med.ptc);
                  const mrpFormatted = formatPrice(med.mrp);
                  const applicablePrice = ptcFormatted ?? mrpFormatted;
                  const showMrpStrike =
                    med.ptc !== null && med.mrp !== null && med.ptc < med.mrp;

                  const medSummary = [
                    med.brand_name,
                    med.strength,
                    med.pack_size,
                  ]
                    .filter(Boolean)
                    .join(" ");

                  const inquiryText = stockInfo.isInStock
                    ? `Hello ${storeName}, is ${medSummary} (${med.generic_name}) currently available in stock?`
                    : `Hello ${storeName}, ${medSummary} (${med.generic_name}) is shown as Out of Stock. When will it be available?`;

                  const medWhatsAppUrl = buildWhatsAppHref(
                    storeWhatsapp,
                    inquiryText
                  );

                  return (
                    <tr
                      key={med.id}
                      className="align-top transition hover:bg-slate-50/70"
                    >
                      {/* Medicine Column */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900">
                          {med.brand_name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-blue-700">
                          <FlaskConical className="h-3 w-3 shrink-0" />
                          <span>{med.generic_name}</span>
                        </div>
                        <span
                          className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                            isVeterinary
                              ? "bg-amber-50 text-amber-800 ring-amber-600/20"
                              : "bg-teal-50 text-teal-800 ring-teal-600/20"
                          }`}
                        >
                          {isVeterinary ? (
                            <PawPrint className="h-3 w-3" />
                          ) : (
                            <Pill className="h-3 w-3" />
                          )}
                          {isVeterinary
                            ? t.medicinesDirectory.categoryVeterinary
                            : t.medicinesDirectory.categoryHuman}
                        </span>
                      </td>

                      {/* Details & Manufacturer Column */}
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {med.strength && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                              {med.strength}
                            </span>
                          )}
                          {med.dosage_form && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                              {med.dosage_form}
                            </span>
                          )}
                          {med.pack_size && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                              {med.pack_size}
                            </span>
                          )}
                        </div>
                        {(med.manufacturer ||
                          disclosurePolicy.showManufacturerMandatory) && (
                          <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-600">
                            <Building2 className="h-3 w-3 shrink-0 text-slate-400" />
                            <span>
                              {med.manufacturer ??
                                t.medicinesDirectory.notApplicable}
                            </span>
                          </p>
                        )}
                      </td>

                      {/* Stock Column */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${stockInfo.classes}`}
                        >
                          {stockInfo.isInStock ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {stockInfo.label}
                        </span>
                      </td>

                      {/* Price Column */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {disclosurePolicy.showPtr ? (
                          <div className="space-y-0.5 text-xs">
                            <p className="text-slate-700">
                              <span className="font-semibold text-blue-700">
                                {t.medicinesDirectory.ptrLabel}:
                              </span>{" "}
                              <span className="font-bold text-slate-900">
                                {ptrFormatted ??
                                  t.medicinesDirectory.notApplicable}
                              </span>
                            </p>
                            <p className="text-slate-700">
                              <span className="font-semibold text-blue-700">
                                {t.medicinesDirectory.ptcLabel}:
                              </span>{" "}
                              <span className="font-bold text-slate-900">
                                {ptcFormatted ??
                                  t.medicinesDirectory.notApplicable}
                              </span>
                            </p>
                            <p className="text-slate-700">
                              <span className="font-semibold text-blue-700">
                                {t.medicinesDirectory.mrpLabel}:
                              </span>{" "}
                              <span className="font-bold text-slate-900">
                                {mrpFormatted ??
                                  t.medicinesDirectory.notApplicable}
                              </span>
                            </p>
                          </div>
                        ) : (
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {applicablePrice ??
                                t.medicinesDirectory.priceOnRequest}
                            </p>
                            {showMrpStrike && mrpFormatted && (
                              <p className="text-[11px] text-slate-400 line-through">
                                {t.medicinesDirectory.mrpLabel} {mrpFormatted}
                              </p>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Inquiry Column */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <a
                            href={buildTelHref(storePhone)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700"
                          >
                            <Phone className="h-3 w-3" />
                            <span>{t.medicinesDirectory.callToCheck}</span>
                          </a>

                          {medWhatsAppUrl && (
                            <a
                              href={medWhatsAppUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                            >
                              <MessageCircle className="h-3 w-3" />
                              <span>
                                {t.medicinesDirectory.whatsappToCheck}
                              </span>
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet View: Compact Medicine Cards (below lg) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {filteredMedicines.map((med) => {
              const stockInfo =
                stockBadgeMap[med.stock_status] ?? stockBadgeMap["In Stock"];
              const isVeterinary = med.category === "Veterinary";

              const ptrFormatted = formatPrice(med.ptr);
              const ptcFormatted = formatPrice(med.ptc);
              const mrpFormatted = formatPrice(med.mrp);

              const applicablePrice = ptcFormatted ?? mrpFormatted;
              const showMrpStrike =
                med.ptc !== null && med.mrp !== null && med.ptc < med.mrp;

              const medSummary = [med.brand_name, med.strength, med.pack_size]
                .filter(Boolean)
                .join(" ");

              const inquiryText = stockInfo.isInStock
                ? `Hello ${storeName}, is ${medSummary} (${med.generic_name}) currently available in stock?`
                : `Hello ${storeName}, ${medSummary} (${med.generic_name}) is shown as Out of Stock. When will it be available?`;

              const medWhatsAppUrl = buildWhatsAppHref(
                storeWhatsapp,
                inquiryText
              );

              return (
                <article
                  key={med.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs transition hover:border-emerald-200"
                >
                  <div>
                    {/* Top Row: Brand Name + Stock Status Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold text-slate-900">
                          {med.brand_name}
                        </h2>
                        <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-blue-700">
                          <FlaskConical className="h-3 w-3 shrink-0" />
                          <span className="truncate">{med.generic_name}</span>
                        </p>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${stockInfo.classes}`}
                      >
                        {stockInfo.isInStock ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {stockInfo.label}
                      </span>
                    </div>

                    {/* Category + Form + Strength + Pack Size Chips */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                          isVeterinary
                            ? "bg-amber-50 text-amber-800 ring-amber-600/20"
                            : "bg-teal-50 text-teal-800 ring-teal-600/20"
                        }`}
                      >
                        {isVeterinary ? (
                          <PawPrint className="h-3 w-3" />
                        ) : (
                          <Pill className="h-3 w-3" />
                        )}
                        {isVeterinary
                          ? t.medicinesDirectory.categoryVeterinary
                          : t.medicinesDirectory.categoryHuman}
                      </span>

                      {med.strength && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {med.strength}
                        </span>
                      )}

                      {med.dosage_form && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {med.dosage_form}
                        </span>
                      )}

                      {med.pack_size && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {med.pack_size}
                        </span>
                      )}
                    </div>

                    {/* Manufacturer */}
                    {(med.manufacturer ||
                      disclosurePolicy.showManufacturerMandatory) && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">
                          <span className="font-medium text-slate-500">
                            {t.medicinesDirectory.manufacturer}:{" "}
                          </span>
                          {med.manufacturer ??
                            t.medicinesDirectory.notApplicable}
                        </span>
                      </p>
                    )}
                  </div>

                  {/* Bottom Section: Price + Availability Contact */}
                  <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-2.5">
                    {disclosurePolicy.showPtr ? (
                      <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-blue-100 bg-blue-50/50 p-2 text-center">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                            {t.medicinesDirectory.ptrLabel}
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-slate-900">
                            {ptrFormatted ?? t.medicinesDirectory.notApplicable}
                          </p>
                        </div>
                        <div className="border-x border-blue-100">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                            {t.medicinesDirectory.ptcLabel}
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-slate-900">
                            {ptcFormatted ?? t.medicinesDirectory.notApplicable}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                            {t.medicinesDirectory.mrpLabel}
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-slate-900">
                            {mrpFormatted ?? t.medicinesDirectory.notApplicable}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                          <Tag className="h-3.5 w-3.5 text-emerald-600" />
                          {t.medicinesDirectory.publicPrice}
                        </span>

                        <div className="flex items-baseline gap-2">
                          {showMrpStrike && mrpFormatted && (
                            <span className="text-xs text-slate-400 line-through">
                              {t.medicinesDirectory.mrpLabel} {mrpFormatted}
                            </span>
                          )}
                          <span className="text-sm font-bold text-slate-900">
                            {applicablePrice ??
                              t.medicinesDirectory.priceOnRequest}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Contact Store for Availability */}
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2">
                      <span className="truncate text-[11px] font-medium text-slate-600">
                        {stockInfo.isInStock
                          ? t.medicinesDirectory.checkAvailabilityPrompt
                          : t.medicinesDirectory.askRestockPrompt}
                      </span>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <a
                          href={buildTelHref(storePhone)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700"
                        >
                          <Phone className="h-3 w-3" />
                          <span>{t.medicinesDirectory.callToCheck}</span>
                        </a>

                        {medWhatsAppUrl && (
                          <a
                            href={medWhatsAppUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                          >
                            <MessageCircle className="h-3 w-3" />
                            <span>{t.medicinesDirectory.whatsappToCheck}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}