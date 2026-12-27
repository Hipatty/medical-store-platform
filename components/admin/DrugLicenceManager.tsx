"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  FileBadge2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Save,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  deleteLicenceAction,
  saveLicenceAction,
} from "@/app/admin/licences/actions";

export interface ManagedLicence {
  id: string;
  licence_number: string;
  licence_type: string | null;
  licence_holder_name: string | null;
  licensed_address: string | null;
  issue_date: string | null;
  validity_details: string | null;
  retention_details: string | null;
  is_verified?: boolean | null;
}

interface DrugLicenceManagerProps {
  licences: ManagedLicence[];
  defaultStoreAddress: string;
}

const LICENCE_TYPE_OPTIONS = [
  "Form 20 (Retail Sale — Non-Schedule C & C1)",
  "Form 21 (Retail Sale — Schedule C & C1)",
  "Form 20B (Wholesale — Non-Schedule C & C1)",
  "Form 21B (Wholesale — Schedule C & C1)",
  "Form 20C (Homoeopathic Retail)",
  "Form 20F (Retail Sale — Schedule X)",
  "Form 20G (Wholesale — Schedule X)",
  "Form 21C (Renewal / Retention Certificate)",
  "Other",
] as const;

interface LicenceFormValues {
  id: string | null;
  licence_number: string;
  licence_type: string;
  licence_holder_name: string;
  licensed_address: string;
  issue_date: string;
  validity_details: string;
  retention_details: string;
}

function createEmptyForm(defaultAddress: string): LicenceFormValues {
  return {
    id: null,
    licence_number: "",
    licence_type: LICENCE_TYPE_OPTIONS[0],
    licence_holder_name: "",
    licensed_address: defaultAddress,
    issue_date: "",
    validity_details: "",
    retention_details: "",
  };
}

function formatDisplayDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export default function DrugLicenceManager({
  licences,
  defaultStoreAddress,
}: DrugLicenceManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [formValues, setFormValues] = useState<LicenceFormValues>(() =>
    createEmptyForm(defaultStoreAddress)
  );
  const [customLicenceType, setCustomLicenceType] = useState<string>("");

  const [deleteTarget, setDeleteTarget] = useState<ManagedLicence | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const openAddForm = () => {
    setFeedback(null);
    setFormValues(createEmptyForm(defaultStoreAddress));
    setCustomLicenceType("");
    setIsFormOpen(true);
  };

  const openEditForm = (lic: ManagedLicence) => {
    setFeedback(null);
    const existingType = lic.licence_type?.trim() || "";
    const isKnownOption = (LICENCE_TYPE_OPTIONS as readonly string[]).includes(
      existingType
    );

    setFormValues({
      id: lic.id,
      licence_number: lic.licence_number ?? "",
      licence_type: existingType
        ? isKnownOption
          ? existingType
          : "Other"
        : LICENCE_TYPE_OPTIONS[0],
      licence_holder_name: lic.licence_holder_name ?? "",
      licensed_address: lic.licensed_address ?? defaultStoreAddress,
      issue_date: lic.issue_date ? lic.issue_date.slice(0, 10) : "",
      validity_details: lic.validity_details ?? "",
      retention_details: lic.retention_details ?? "",
    });
    setCustomLicenceType(existingType && !isKnownOption ? existingType : "");
    setIsFormOpen(true);
  };

  const closeForm = () => {
    if (isPending) return;
    setIsFormOpen(false);
  };

  const handleSave = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);

    const resolvedType =
      formValues.licence_type === "Other"
        ? customLicenceType.trim()
        : formValues.licence_type;

    if (!resolvedType) {
      setFeedback({
        type: "error",
        message: "Please specify the Drug Licence Type / Form.",
      });
      return;
    }

    startTransition(async () => {
      const result = await saveLicenceAction({
        id: formValues.id,
        licence_number: formValues.licence_number,
        licence_type: resolvedType,
        licence_holder_name: formValues.licence_holder_name,
        licensed_address: formValues.licensed_address,
        issue_date: formValues.issue_date,
        validity_details: formValues.validity_details,
        retention_details: formValues.retention_details,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setFeedback({ type: "success", message: result.message });
      setIsFormOpen(false);
      router.refresh();
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setFeedback(null);

    startTransition(async () => {
      const result = await deleteLicenceAction(deleteTarget.id);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.message });
        return;
      }

      setFeedback({ type: "success", message: result.message });
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-600 sm:text-sm">
          {licences.length === 0
            ? "No drug licences added yet."
            : `${licences.length} ${
                licences.length === 1 ? "Drug Licence" : "Drug Licences"
              } listed`}
        </p>

        {!isFormOpen && (
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Licence</span>
          </button>
        )}
      </div>

      {/* Status Alerts */}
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

      {/* Add / Edit Licence Form Panel */}
      {isFormOpen && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <FileBadge2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  {formValues.id
                    ? "Edit Drug Licence"
                    : "Add New Drug Licence"}
                </h2>
                <p className="text-xs text-slate-500">
                  Enter official drug licence details exactly as printed on your
                  certificate.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeForm}
              disabled={isPending}
              aria-label="Close form"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Licence Number */}
              <div>
                <label
                  htmlFor="licence_number"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Drug Licence Number <span className="text-rose-600">*</span>
                </label>
                <input
                  id="licence_number"
                  type="text"
                  required
                  disabled={isPending}
                  value={formValues.licence_number}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      licence_number: e.target.value,
                    }))
                  }
                  placeholder="e.g., UP-HTR-20-123456"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Licence Type */}
              <div>
                <label
                  htmlFor="licence_type"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Licence Type / Form <span className="text-rose-600">*</span>
                </label>
                <select
                  id="licence_type"
                  required
                  disabled={isPending}
                  value={formValues.licence_type}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      licence_type: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                >
                  {LICENCE_TYPE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom Licence Type if Other is selected */}
              {formValues.licence_type === "Other" && (
                <div className="sm:col-span-2">
                  <label
                    htmlFor="custom_licence_type"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Specify Licence Type / Form{" "}
                    <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="custom_licence_type"
                    type="text"
                    required
                    disabled={isPending}
                    value={customLicenceType}
                    onChange={(e) => setCustomLicenceType(e.target.value)}
                    placeholder="e.g., Form 20-BB or Restricted Licence"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                  />
                </div>
              )}

              {/* Licence Holder Name */}
              <div>
                <label
                  htmlFor="licence_holder_name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Licence Holder Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="licence_holder_name"
                  type="text"
                  required
                  disabled={isPending}
                  value={formValues.licence_holder_name}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      licence_holder_name: e.target.value,
                    }))
                  }
                  placeholder="Proprietor / Firm Name on Licence"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Issue Date */}
              <div>
                <label
                  htmlFor="issue_date"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Issue Date
                </label>
                <input
                  id="issue_date"
                  type="date"
                  disabled={isPending}
                  value={formValues.issue_date}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      issue_date: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Validity Details */}
              <div>
                <label
                  htmlFor="validity_details"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Validity Details
                </label>
                <input
                  id="validity_details"
                  type="text"
                  disabled={isPending}
                  value={formValues.validity_details}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      validity_details: e.target.value,
                    }))
                  }
                  placeholder="e.g., Valid up to 31 Dec 2029 (Perpetual)"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Retention Details */}
              <div>
                <label
                  htmlFor="retention_details"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Retention Details
                </label>
                <input
                  id="retention_details"
                  type="text"
                  disabled={isPending}
                  value={formValues.retention_details}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      retention_details: e.target.value,
                    }))
                  }
                  placeholder="e.g., Retention Fee Paid — Valid till 2030"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Licensed Premises Address */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="licensed_address"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Licensed Store Address
                </label>
                <textarea
                  id="licensed_address"
                  rows={2}
                  disabled={isPending}
                  value={formValues.licensed_address}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      licensed_address: e.target.value,
                    }))
                  }
                  placeholder="Full licensed premises address as shown on the Drug Licence"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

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
                      {formValues.id ? "Update Licence" : "Save Licence"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Existing Licences List */}
      {licences.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <FileBadge2 className="mx-auto h-9 w-9 text-slate-300" />
          <h3 className="mt-3 text-sm font-bold text-slate-900">
            No Drug Licences Added
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Add your Form 20, Form 21, or other valid drug licences so customers
            and Drug Inspectors can verify them online.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {licences.map((lic) => (
            <article
              key={lic.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {lic.licence_number}
                      </h3>
                      {lic.is_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                          <BadgeCheck className="h-3 w-3" />
                          Verified
                        </span>
                      )}
                    </div>
                    {lic.licence_type && (
                      <p className="mt-1 text-xs font-semibold text-emerald-700">
                        {lic.licence_type}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditForm(lic)}
                      disabled={isPending}
                      aria-label={`Edit licence ${lic.licence_number}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(lic)}
                      disabled={isPending}
                      aria-label={`Delete licence ${lic.licence_number}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <dl className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                  {lic.licence_holder_name && (
                    <div className="flex items-start gap-2">
                      <User className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <div>
                        <dt className="inline font-medium text-slate-500">
                          Holder:{" "}
                        </dt>
                        <dd className="inline font-semibold text-slate-800">
                          {lic.licence_holder_name}
                        </dd>
                      </div>
                    </div>
                  )}

                  {lic.issue_date && (
                    <div className="flex items-start gap-2">
                      <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <div>
                        <dt className="inline font-medium text-slate-500">
                          Issued:{" "}
                        </dt>
                        <dd className="inline font-semibold text-slate-800">
                          {formatDisplayDate(lic.issue_date)}
                        </dd>
                      </div>
                    </div>
                  )}

                  {lic.validity_details && (
                    <div>
                      <dt className="inline font-medium text-slate-500">
                        Validity:{" "}
                      </dt>
                      <dd className="inline text-slate-800">
                        {lic.validity_details}
                      </dd>
                    </div>
                  )}

                  {lic.retention_details && (
                    <div>
                      <dt className="inline font-medium text-slate-500">
                        Retention:{" "}
                      </dt>
                      <dd className="inline text-slate-800">
                        {lic.retention_details}
                      </dd>
                    </div>
                  )}

                  {lic.licensed_address && (
                    <div className="flex items-start gap-2 pt-1">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <dd className="leading-relaxed text-slate-600">
                        {lic.licensed_address}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-licence-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3
                  id="delete-licence-title"
                  className="text-base font-bold text-slate-900"
                >
                  Delete Drug Licence?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  Are you sure you want to permanently remove licence{" "}
                  <span className="font-bold text-slate-900">
                    {deleteTarget.licence_number}
                  </span>
                  ? It will immediately be removed from your public pharmacy
                  page.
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
                    <span>Yes, Delete Licence</span>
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