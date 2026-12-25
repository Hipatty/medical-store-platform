import { Pill } from "lucide-react";

interface MedicineStockCardProps {
  brandName: string;
  genericName: string;
  manufacturer: string;
  strength?: string;
  dosageForm?: string;
  packSize?: string;
  category?: "Human" | "Veterinary";
  stockStatus: "In Stock" | "Out of Stock";
  mrp?: number;
  ptr?: number;
  ptc?: number;
  showHospitalPricing?: boolean;
}

export default function MedicineStockCard({
  brandName,
  genericName,
  manufacturer,
  strength,
  dosageForm,
  packSize,
  category = "Human",
  stockStatus,
  mrp,
  ptr,
  ptc,
  showHospitalPricing = false,
}: MedicineStockCardProps) {
  const isInStock = stockStatus === "In Stock";

  return (
    <div className="medical-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">
              {brandName}
              {strength ? ` ${strength}` : ""}
            </h3>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {category}
            </span>
          </div>
          <p className="mt-1 text-xs font-medium text-medical-blue-700 sm:text-sm">
            {genericName}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
            isInStock
              ? "bg-medical-green-50 text-medical-green-700 border border-medical-green-100"
              : "bg-red-50 text-red-700 border border-red-100"
          }`}
        >
          {stockStatus}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1">
          <Pill className="h-3.5 w-3.5 text-slate-400" />
          {dosageForm || "Medicine"}
          {packSize ? ` • ${packSize}` : ""}
        </span>
        <span>Mfr: {manufacturer}</span>
      </div>

      {/* Pricing Row */}
      <div className="mt-3.5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs sm:text-sm">
        {typeof mrp === "number" && (
          <div>
            <span className="text-slate-500">MRP: </span>
            <span className="font-bold text-slate-900">₹{mrp.toFixed(2)}</span>
          </div>
        )}

        {showHospitalPricing && typeof ptr === "number" && (
          <div>
            <span className="text-slate-500">PTR: </span>
            <span className="font-semibold text-slate-800">
              ₹{ptr.toFixed(2)}
            </span>
          </div>
        )}

        {showHospitalPricing && typeof ptc === "number" && (
          <div>
            <span className="text-slate-500">PTC: </span>
            <span className="font-semibold text-medical-green-700">
              ₹{ptc.toFixed(2)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}