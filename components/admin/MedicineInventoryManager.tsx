"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Loader2,
  Pencil,
  Pill,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  deleteMedicineAction,
  saveMedicineAction,
  updateMedicineStockStatusAction,
  type StockStatus,
} from "@/app/admin/medicines/actions";
import StockExportButtons from "@/components/admin/StockExportButtons";

export interface ManagedMedicine {
  id: string;
  brand_name: string;
  generic_name: string | null;
  manufacturer: string | null;
  strength?: string | null;
  category: string | null;
  dosage_form: string | null;
  pack_size: string | null;
  mrp: number | null;
  ptr: number | null;
  ptc: number | null;
  stock_status: StockStatus;
  requires_prescription: boolean;
  updated_at: string | null;
}

interface MedicineInventoryManagerProps {
  storeSlug: string;
  medicines: ManagedMedicine[];
  isHospitalPharmacy: boolean;
}

interface MedicineFormValues {
  id: string | null;
  brand_name: string;
  generic_name: string;
  manufacturer: string;
  category: string;
  dosage_form: string;
  pack_size: string;
  mrp: string;
  ptr: string;
  ptc: string;
  stock_status: StockStatus;
  requires_prescription: boolean;
}

const DEFAULT_CATEGORIES = [
  "Human",
  "Veterinary",
  "OTC / Wellness",
  "Surgical / Medical Device",
  "Ayurvedic / Herbal",
] as const;

const DOSAGE_FORM_OPTIONS = [
  "",
  "Tablet",
  "Capsule",
  "Syrup / Suspension",
  "Injection",
  "Ointment / Cream / Gel",
  "Drops (Eye / Ear / Nasal)",
  "Inhaler / Respule",
  "Powder / Sachet",
  "Surgical / Consumable",
  "Other",
] as const;

function createEmptyForm(): MedicineFormValues {
  return {
    id: null,
    brand_name: "",
    generic_name: "",
    manufacturer: "",
    category: "Human",
    dosage_form: "",
    pack_size: "",
    mrp: "",
    ptr: "",
    ptc: "",
    stock_status: "In Stock",
    requires_prescription: false,
  };
}

function formatPrice(value: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return `₹${Number(value).toFixed(2)}`;
}

export default function MedicineInventoryManager({
  storeSlug,
  medicines,
  isHospitalPharmacy,
}: MedicineInventoryManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [rxFilter, setRxFilter] = useState<string>("ALL");

  // Add / Edit form states
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [formValues, setFormValues] = useState<MedicineFormValues>(() =>
    createEmptyForm()
  );

  // Action states
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedMedicine | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    for (const med of medicines) {
      if (med.category && med.category.trim()) {
        set.add(med.category.trim());
      }
    }
    return Array.from(set);
  }, [medicines]);

  const filteredMedicines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return medicines.filter((med) => {
      if (statusFilter !== "ALL" && med.stock_status !== statusFilter) {
        return false;
      }

      if (
        categoryFilter !== "ALL" &&
        (med.category ?? "Human").toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }

      if (rxFilter === "RX" && !med.requires_prescription) {
        return false;
      }
      if (rxFilter === "OTC" && med.requires_prescription) {
        return false;
      }

      if (q) {
        const haystack = [
          med.brand_name,
          med.generic_name ?? "",
          med.manufacturer ?? "",
          med.strength ?? "",
          med.dosage_form ?? "",
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      }

      return true;
    });
  }, [medicines, searchQuery, statusFilter, categoryFilter, rxFilter]);

  const counts = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    for (const m of medicines) {
      if (m.stock_status === "In Stock") inStock++;
      else if (m.stock_status === "Low Stock") lowStock++;
      else outOfStock++;
    }
    return { total: medicines.length, inStock, lowStock, outOfStock };
  }, [medicines]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    statusFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    rxFilter !== "ALL";

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    setRxFilter("ALL");
  };

  const openAddForm = () => {
    setFeedback(null);
    setFormValues(createEmptyForm());
    setIsFormOpen(true);
  };

  const openEditForm = (med: ManagedMedicine) => {
    setFeedback(null);
    setFormValues({
      id: med.id,
      brand_name: med.brand_name ?? "",
      generic_name: med.generic_name ?? "",
      manufacturer: med.manufacturer ?? "",
      category: med.category ?? "Human",
      dosage_form: med.dosage_form ?? "",
      pack_size: med.pack_size ?? "",
      mrp: med.mrp !== null && med.mrp !== undefined ? String(med.mrp) : "",
      ptr: med.ptr !== null && med.ptr !== undefined ? String(med.ptr) : "",
      ptc: med.ptc !== null && med.ptc !== undefined ? String(med.ptc) : "",
      stock_status: med.stock_status ?? "In Stock",
      requires_prescription: Boolean(med.requires_prescription),
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    if (isPending) return;
    setIsFormOpen(false);
  };

  const handleSave = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const result = await saveMedicineAction(formValues);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setFeedback({ type: "success", message: result.message });
      setIsFormOpen(false);
      router.refresh();
    });
  };

  const handleQuickStockToggle = (
    med: ManagedMedicine,
    nextStatus: StockStatus
  ) => {
    if (med.stock_status === nextStatus) return;
    setFeedback(null);
    setUpdatingStatusId(med.id);

    startTransition(async () => {
      const result = await updateMedicineStockStatusAction(med.id, nextStatus);
      setUpdatingStatusId(null);

      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setFeedback({
        type: "success",
        message: `"${med.brand_name}" marked as ${nextStatus}.`,
      });
      router.refresh();
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setFeedback(null);

    startTransition(async () => {
      const result = await deleteMedicineAction(deleteTarget.id);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setFeedback({
        type: "success",
        message: `"${deleteTarget.brand_name}" deleted from inventory.`,
      });
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {/* Quick Stats Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            Total Medicines
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {counts.total}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200/80 bg-white px-4 py-3 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">In Stock</p>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {counts.inStock}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200/80 bg-white px-4 py-3 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">Low Stock</p>
          <p className="mt-1 text-xl font-bold text-amber-700">
            {counts.lowStock}
          </p>
        </div>
        <div className="rounded-xl border border-rose-200/80 bg-white px-4 py-3 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            Out of Stock
          </p>
          <p className="mt-1 text-xl font-bold text-rose-700">
            {counts.outOfStock}
          </p>
        </div>
      </div>

      {/* Search, Export & Add Toolbar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by brand name, generic / salt, strength, or manufacturer..."
              aria-label="Search medicines"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            />
          </div>

          {/* Task 9.14: Export CSV / Excel + Add Medicine */}
          <div className="flex flex-wrap items-center gap-2">
            <StockExportButtons
              storeSlug={storeSlug}
              allMedicines={medicines}
              filteredMedicines={filteredMedicines}
              hasActiveFilters={hasActiveFilters}
            />

            {!isFormOpen && (
              <button
                type="button"
                onClick={openAddForm}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Add Medicine</span>
              </button>
            )}
          </div>
        </div>

        {/* Filters Row */}
        <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            <span>Filters:</span>
          </span>

          <select
            aria-label="Filter by stock status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
          >
            <option value="ALL">All Stock Status</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by prescription type"
            value={rxFilter}
            onChange={(e) => setRxFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
          >
            <option value="ALL">All (Rx &amp; OTC)</option>
            <option value="RX">Prescription Only (Rx)</option>
            <option value="OTC">Non-Prescription / OTC</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}

          <span className="ml-auto text-xs font-medium text-slate-500">
            Showing {filteredMedicines.length} of {medicines.length}
          </span>
        </div>
      </section>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium sm:text-sm ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <p>{feedback.message}</p>
        </div>
      )}

      {/* Add / Edit Medicine Form Panel */}
      {isFormOpen && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Pill className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  {formValues.id ? "Edit Medicine" : "Add New Medicine"}
                </h2>
                <p className="text-xs text-slate-500">
                  Update availability and transparent pricing for your public
                  medicine directory.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeForm}
              disabled={isPending}
              aria-label="Close medicine form"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {/* Brand Name */}
              <div>
                <label
                  htmlFor="brand_name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Medicine / Brand Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="brand_name"
                  type="text"
                  required
                  disabled={isPending}
                  value={formValues.brand_name}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      brand_name: e.target.value,
                    }))
                  }
                  placeholder="e.g., Dolo 650"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Generic / Composition */}
              <div>
                <label
                  htmlFor="generic_name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Generic Name / Composition
                </label>
                <input
                  id="generic_name"
                  type="text"
                  disabled={isPending}
                  value={formValues.generic_name}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      generic_name: e.target.value,
                    }))
                  }
                  placeholder="e.g., Paracetamol 650 mg"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Manufacturer */}
              <div>
                <label
                  htmlFor="manufacturer"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Manufacturer / Company{" "}
                  {isHospitalPharmacy && (
                    <span className="text-rose-600">*</span>
                  )}
                </label>
                <input
                  id="manufacturer"
                  type="text"
                  required={isHospitalPharmacy}
                  disabled={isPending}
                  value={formValues.manufacturer}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      manufacturer: e.target.value,
                    }))
                  }
                  placeholder="e.g., Micro Labs Ltd."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Category */}
              <div>
                <label
                  htmlFor="med_category"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Category
                </label>
                <select
                  id="med_category"
                  disabled={isPending}
                  value={formValues.category}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                >
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dosage Form */}
              <div>
                <label
                  htmlFor="dosage_form"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Dosage Form
                </label>
                <select
                  id="dosage_form"
                  disabled={isPending}
                  value={formValues.dosage_form}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      dosage_form: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                >
                  {DOSAGE_FORM_OPTIONS.map((opt) => (
                    <option key={opt || "none"} value={opt}>
                      {opt || "Select dosage form (optional)"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pack Size */}
              <div>
                <label
                  htmlFor="pack_size"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Pack Size
                </label>
                <input
                  id="pack_size"
                  type="text"
                  disabled={isPending}
                  value={formValues.pack_size}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      pack_size: e.target.value,
                    }))
                  }
                  placeholder="e.g., Strip of 15 Tablets / 100 ml"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* MRP */}
              <div>
                <label
                  htmlFor="mrp"
                  className="block text-xs font-semibold text-slate-700"
                >
                  MRP (₹)
                </label>
                <input
                  id="mrp"
                  type="number"
                  step="0.01"
                  min="0"
                  disabled={isPending}
                  value={formValues.mrp}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, mrp: e.target.value }))
                  }
                  placeholder="e.g., 33.76"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* PTC */}
              <div>
                <label
                  htmlFor="ptc"
                  className="block text-xs font-semibold text-slate-700"
                >
                  PTC — Selling Price (₹)
                </label>
                <input
                  id="ptc"
                  type="number"
                  step="0.01"
                  min="0"
                  disabled={isPending}
                  value={formValues.ptc}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, ptc: e.target.value }))
                  }
                  placeholder="Optional customer price"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* PTR */}
              <div>
                <label
                  htmlFor="ptr"
                  className="block text-xs font-semibold text-slate-700"
                >
                  PTR — Price to Retailer (₹)
                </label>
                <input
                  id="ptr"
                  type="number"
                  step="0.01"
                  min="0"
                  disabled={isPending}
                  value={formValues.ptr}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, ptr: e.target.value }))
                  }
                  placeholder="Optional PTR"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Stock Status */}
              <div>
                <label
                  htmlFor="stock_status"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Stock Status <span className="text-rose-600">*</span>
                </label>
                <select
                  id="stock_status"
                  required
                  disabled={isPending}
                  value={formValues.stock_status}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      stock_status: e.target.value as StockStatus,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                >
                  <option value="In Stock">In Stock</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Out of Stock">Out of Stock</option>
                </select>
              </div>

              {/* Prescription Required Checkbox */}
              <div className="flex items-end sm:col-span-2">
                <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={formValues.requires_prescription}
                    disabled={isPending}
                    onChange={(e) =>
                      setFormValues((prev) => ({
                        ...prev,
                        requires_prescription: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Prescription Required (Schedule H / H1 / X)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Displays an Rx badge on your public medicine listing.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={closeForm}
                disabled={isPending}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>
                      {formValues.id ? "Update Medicine" : "Save Medicine"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Medicines List */}
      {filteredMedicines.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Pill className="mx-auto h-9 w-9 text-slate-300" />
          <h3 className="mt-3 text-sm font-bold text-slate-900">
            {medicines.length === 0
              ? "No Medicines in Inventory Yet"
              : "No Medicines Match Your Search or Filter"}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {medicines.length === 0
              ? "Click Add Medicine above to start listing your live pharmacy stock."
              : "Try clearing filters or searching with a different brand or generic name."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMedicines.map((med) => {
            const isUpdatingThis = updatingStatusId === med.id;
            const isInStock = med.stock_status === "In Stock";
            const isOutOfStock = med.stock_status === "Out of Stock";

            return (
              <article
                key={med.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-slate-300 sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  {/* Left: Medicine Identity & Prices */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                        {med.brand_name}
                      </h3>

                      {med.strength && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {med.strength}
                        </span>
                      )}

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isInStock
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                            : isOutOfStock
                              ? "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20"
                              : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isInStock
                              ? "bg-emerald-600"
                              : isOutOfStock
                                ? "bg-rose-600"
                                : "bg-amber-600"
                          }`}
                        />
                        {med.stock_status}
                      </span>

                      {med.requires_prescription && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                          Rx
                        </span>
                      )}

                      {med.category && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {med.category}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      {med.generic_name && (
                        <span className="font-medium text-slate-700">
                          {med.generic_name}
                        </span>
                      )}
                      {med.manufacturer && <span>By {med.manufacturer}</span>}
                      {med.dosage_form && <span>• {med.dosage_form}</span>}
                      {med.pack_size && <span>• {med.pack_size}</span>}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                      <span className="rounded-lg bg-slate-50 px-2.5 py-1 font-semibold text-slate-800 ring-1 ring-slate-200/80">
                        MRP: {formatPrice(med.mrp)}
                      </span>
                      {med.ptc !== null && (
                        <span className="rounded-lg bg-emerald-50/70 px-2.5 py-1 font-semibold text-emerald-800 ring-1 ring-emerald-200/70">
                          PTC: {formatPrice(med.ptc)}
                        </span>
                      )}
                      {(isHospitalPharmacy || med.ptr !== null) && (
                        <span className="rounded-lg bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 ring-1 ring-slate-200/80">
                          PTR: {formatPrice(med.ptr)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Quick Stock Actions + Edit + Delete */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 lg:shrink-0 lg:border-t-0 lg:pt-0">
                    {!isInStock && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleQuickStockToggle(med, "In Stock")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
                      >
                        {isUpdatingThis ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        <span>Mark In Stock</span>
                      </button>
                    )}

                    {!isOutOfStock && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          handleQuickStockToggle(med, "Out of Stock")
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
                      >
                        {isUpdatingThis ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        <span>Mark Out of Stock</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => openEditForm(med)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setDeleteTarget(med)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-medicine-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3
                  id="delete-medicine-title"
                  className="text-base font-bold text-slate-900"
                >
                  Delete Medicine?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  Are you sure you want to remove{" "}
                  <span className="font-bold text-slate-900">
                    {deleteTarget.brand_name}
                  </span>{" "}
                  from your inventory? If it is temporarily unavailable, you can
                  mark it <strong>Out of Stock</strong> instead.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isPending}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    <span>Yes, Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}