"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  Store,
} from "lucide-react";
import {
  updateStoreProfileAction,
  type StoreProfileActionState,
} from "@/app/admin/profile/actions";

export interface EditableStoreProfile {
  store_name: string;
  category: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  phone: string;
  whatsapp: string | null;
  google_maps_url: string | null;
  opening_time: string | null;
  closing_time: string | null;
  weekly_holidays: string | null;
  emergency_phone: string | null;
}

interface StoreProfileFormProps {
  storeSlug: string;
  initialData: EditableStoreProfile;
}

const INITIAL_STATE: StoreProfileActionState = {
  status: "idle",
  message: null,
};

export default function StoreProfileForm({
  storeSlug,
  initialData,
}: StoreProfileFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  const [state, formAction, isPending] = useActionState(
    async (
      prevState: StoreProfileActionState,
      formData: FormData
    ): Promise<StoreProfileActionState> => {
      setCancelNotice(null);
      const result = await updateStoreProfileAction(prevState, formData);
      if (result.status === "success") {
        setHasUnsavedChanges(false);
      }
      return result;
    },
    INITIAL_STATE
  );

  const handleCancel = () => {
    formRef.current?.reset();
    setHasUnsavedChanges(false);
    setCancelNotice("Unsaved changes were discarded.");
  };

  return (
    <form
      ref={formRef}
      action={formAction}
      onChange={() => {
        if (!hasUnsavedChanges) setHasUnsavedChanges(true);
        if (cancelNotice) setCancelNotice(null);
      }}
      className="space-y-6"
    >
      {/* Section 1: Store Identity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Store className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Basic Store Identity
            </h2>
            <p className="text-xs text-slate-500">
              Official pharmacy name and store category shown to customers.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="store_name"
              className="block text-xs font-semibold text-slate-700"
            >
              Store Name <span className="text-rose-600">*</span>
            </label>
            <input
              id="store_name"
              name="store_name"
              type="text"
              required
              disabled={isPending}
              defaultValue={initialData.store_name}
              placeholder="e.g., Shri Balaji Medical Store"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="category"
              className="block text-xs font-semibold text-slate-700"
            >
              Store Category <span className="text-rose-600">*</span>
            </label>
            <select
              id="category"
              name="category"
              required
              disabled={isPending}
              defaultValue={initialData.category || "Human"}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            >
              <option value="Human">Human Medical Store</option>
              <option value="Veterinary">Veterinary Medical Store</option>
              <option value="Both">Both (Human &amp; Veterinary)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Section 2: Address & Google Maps Location */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <MapPin className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Address &amp; Location
            </h2>
            <p className="text-xs text-slate-500">
              Full licensed store address and Google Maps directions link.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="address"
              className="block text-xs font-semibold text-slate-700"
            >
              Full Address <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="address"
              name="address"
              rows={2}
              required
              disabled={isPending}
              defaultValue={initialData.address}
              placeholder="Shop No., Building / Street, Landmark"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="city"
              className="block text-xs font-semibold text-slate-700"
            >
              City / Town <span className="text-rose-600">*</span>
            </label>
            <input
              id="city"
              name="city"
              type="text"
              required
              disabled={isPending}
              defaultValue={initialData.city}
              placeholder="e.g., Hathras"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="district"
              className="block text-xs font-semibold text-slate-700"
            >
              District <span className="text-rose-600">*</span>
            </label>
            <input
              id="district"
              name="district"
              type="text"
              required
              disabled={isPending}
              defaultValue={initialData.district}
              placeholder="e.g., Hathras"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="state"
              className="block text-xs font-semibold text-slate-700"
            >
              State <span className="text-rose-600">*</span>
            </label>
            <input
              id="state"
              name="state"
              type="text"
              required
              disabled={isPending}
              defaultValue={initialData.state}
              placeholder="e.g., Uttar Pradesh"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="pincode"
              className="block text-xs font-semibold text-slate-700"
            >
              PIN Code <span className="text-rose-600">*</span>
            </label>
            <input
              id="pincode"
              name="pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              disabled={isPending}
              defaultValue={initialData.pincode}
              placeholder="e.g., 204101"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="google_maps_url"
              className="block text-xs font-semibold text-slate-700"
            >
              Google Maps URL
            </label>
            <input
              id="google_maps_url"
              name="google_maps_url"
              type="url"
              disabled={isPending}
              defaultValue={initialData.google_maps_url ?? ""}
              placeholder="https://maps.google.com/?q=..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>
      </section>

      {/* Section 3: Contact Numbers */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Phone className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Contact &amp; Emergency Details
            </h2>
            <p className="text-xs text-slate-500">
              Direct phone, WhatsApp, and optional emergency contact number.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="phone"
              className="block text-xs font-semibold text-slate-700"
            >
              Phone Number <span className="text-rose-600">*</span>
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              required
              disabled={isPending}
              defaultValue={initialData.phone}
              placeholder="+91 9876543210"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="whatsapp"
              className="block text-xs font-semibold text-slate-700"
            >
              WhatsApp Number
            </label>
            <input
              id="whatsapp"
              name="whatsapp"
              type="tel"
              disabled={isPending}
              defaultValue={initialData.whatsapp ?? ""}
              placeholder="+91 9876543210"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="emergency_phone"
              className="block text-xs font-semibold text-slate-700"
            >
              Emergency Contact
            </label>
            <input
              id="emergency_phone"
              name="emergency_phone"
              type="tel"
              disabled={isPending}
              defaultValue={initialData.emergency_phone ?? ""}
              placeholder="Optional 24x7 / emergency no."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>
      </section>

      {/* Section 4: Store Timings & Weekly Holidays */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Store Timings &amp; Holidays
            </h2>
            <p className="text-xs text-slate-500">
              Daily opening hours and weekly off days.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="opening_time"
              className="block text-xs font-semibold text-slate-700"
            >
              Opening Timings
            </label>
            <input
              id="opening_time"
              name="opening_time"
              type="text"
              disabled={isPending}
              defaultValue={initialData.opening_time ?? ""}
              placeholder="e.g., 09:00 AM"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="closing_time"
              className="block text-xs font-semibold text-slate-700"
            >
              Closing Timings
            </label>
            <input
              id="closing_time"
              name="closing_time"
              type="text"
              disabled={isPending}
              defaultValue={initialData.closing_time ?? ""}
              placeholder="e.g., 09:30 PM"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="weekly_holidays"
              className="block text-xs font-semibold text-slate-700"
            >
              Weekly Holidays
            </label>
            <input
              id="weekly_holidays"
              name="weekly_holidays"
              type="text"
              disabled={isPending}
              defaultValue={initialData.weekly_holidays ?? ""}
              placeholder="e.g., Sunday (or Open All Days)"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>
      </section>

      {/* Task 8.7: Confirmation / Error / Cancel Feedback */}
      {state.status === "error" && state.message && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{state.message}</p>
        </div>
      )}

      {state.status === "success" && state.message && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 sm:text-sm"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <p>{state.message}</p>
          </div>
          <Link
            href={`/${storeSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
          >
            <span>Preview Website</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {cancelNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-2.5 text-xs font-medium text-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <p>{cancelNotice}</p>
        </div>
      )}

      {/* Task 8.7: Save Changes, Cancel & Preview Website Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:px-6">
        <Link
          href={`/${storeSlug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 sm:text-sm"
        >
          <span>Preview Website</span>
          <ExternalLink className="h-4 w-4" />
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isPending || !hasUnsavedChanges}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Cancel</span>
          </button>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}