"use client";

import { Building2, HeartPulse, PawPrint, Pill } from "lucide-react";
import type { StoreCategory } from "@/types/store";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface StoreCategoryBadgeProps {
  category: StoreCategory;
  isHospitalPharmacy?: boolean;
  size?: "sm" | "md";
  className?: string;
}

const CATEGORY_STYLES: Record<
  StoreCategory,
  {
    classes: string;
    Icon: typeof Pill;
  }
> = {
  Human: {
    classes: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    Icon: Pill,
  },
  Veterinary: {
    classes: "bg-amber-50 text-amber-800 ring-amber-600/20",
    Icon: PawPrint,
  },
  Both: {
    classes: "bg-teal-50 text-teal-800 ring-teal-600/20",
    Icon: HeartPulse,
  },
};

export default function StoreCategoryBadge({
  category,
  isHospitalPharmacy = false,
  size = "md",
  className = "",
}: StoreCategoryBadgeProps) {
  const { t } = useLanguage();
  const style = CATEGORY_STYLES[category] ?? CATEGORY_STYLES.Human;
  const CategoryIcon = style.Icon;
  const label = t.categories[category] ?? t.categories.Human;

  const sizeClasses =
    size === "sm"
      ? "px-2 py-0.5 text-[11px] gap-1"
      : "px-2.5 py-1 text-xs gap-1.5";

  const iconSizeClasses = size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5";

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      <span
        className={`inline-flex items-center rounded-full font-medium ring-1 ring-inset ${sizeClasses} ${style.classes}`}
      >
        <CategoryIcon className={`${iconSizeClasses} shrink-0`} />
        <span>{label}</span>
      </span>

      {isHospitalPharmacy && (
        <span
          className={`inline-flex items-center rounded-full bg-blue-50 font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20 ${sizeClasses}`}
        >
          <Building2 className={`${iconSizeClasses} shrink-0`} />
          <span>{t.categories.hospitalPharmacy}</span>
        </span>
      )}
    </div>
  );
}