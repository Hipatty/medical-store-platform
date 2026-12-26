import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileBadge2,
  Globe,
  History,
  Lock,
  Package,
  Pill,
  QrCode,
  ShieldCheck,
  Store,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  hasStoreOwnerPermission,
  requireStoreOwnerContext,
  type StoreOwnerPermission,
} from "@/lib/auth/storeOwnerPermissions";
import { getAdminDashboardSummary } from "@/lib/supabase/adminDashboardQueries";
import LoadingIndicator from "@/components/ui/LoadingIndicator";

interface DashboardModule {
  permission: StoreOwnerPermission;
  title: string;
  description: string;
  href: string;
  icon: typeof Store;
  statusLabel: string;
}

const OWNER_MODULES: DashboardModule[] = [
  {
    permission: "manage_profile",
    title: "Store Profile",
    description:
      "Update store name, address, timings, phone, WhatsApp, and hospital mode.",
    href: "/admin/profile",
    icon: Store,
    statusLabel: "Owner Access",
  },
  {
    permission: "manage_pharmacists",
    title: "Pharmacist Details",
    description:
      "Add or update registered pharmacist name, council, registration no., and photo.",
    href: "/admin/pharmacists",
    icon: UserCheck,
    statusLabel: "Owner Access",
  },
  {
    permission: "manage_licences",
    title: "Drug Licence Details",
    description:
      "Manage Form 20 / 21 drug licence numbers, validity, and retention details.",
    href: "/admin/licences",
    icon: FileBadge2,
    statusLabel: "Owner Access",
  },
  {
    permission: "manage_medicines",
    title: "Medicine Stock",
    description:
      "Add, edit, or bulk-update medicine availability, MRP, PTR, and PTC.",
    href: "/admin/medicines",
    icon: Pill,
    statusLabel: "Owner Access",
  },
  {
    permission: "generate_qr",
    title: "QR Poster",
    description:
      "Generate and download printable QR code for your public store & stock page.",
    href: "/admin/qr-code",
    icon: QrCode,
    statusLabel: "Owner Access",
  },
  {
    permission: "view_upload_history",
    title: "Upload History",
    description:
      "Review past bulk medicine stock uploads, counts, and timestamps.",
    href: "/admin/upload-history",
    icon: History,
    statusLabel: "Owner Access",
  },
];

function formatDateTimeIST(isoDate: string | null): string {
  if (!isoDate) return "Not updated yet";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Not updated yet";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

function formatDateOnlyIST(isoDate: string | null): string {
  if (!isoDate) return "Update required now";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Update required now";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

async function AdminDashboardContent() {
  const context = await requireStoreOwnerContext();
  const { user, store } = context;

  const summary = store
    ? await getAdminDashboardSummary(
        store.id,
        store.is_active,
        store.stock_updated_at
      )
    : null;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                {store ? store.store_name : "Store Owner Dashboard"}
              </h1>
              <p className="text-xs text-slate-500">
                Signed in as{" "}
                <span className="font-semibold text-slate-700">
                  {user.email}
                </span>
              </p>
            </div>
          </div>

          {store && (
            <Link
              href={`/${store.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <span>View Public Store</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {store && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              <Lock className="h-3 w-3" />
              Scoped to Your Store Only
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
              {store.city}, {store.state}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
              /{store.slug}
            </span>
          </div>
        )}
      </header>

      {/* No Store Linked Guard */}
      {!store || !summary ? (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-amber-950">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h2 className="text-sm font-bold text-amber-900 sm:text-base">
                No Medical Store Assigned to This Account
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-amber-800 sm:text-sm">
                For security, store owners can only access and manage their own
                registered medical store. Please contact the platform
                administrator to link your account to your store profile.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* 7 Dashboard Summary Cards */}
          <section
            aria-labelledby="dashboard-summary-heading"
            className="space-y-3"
          >
            <h2
              id="dashboard-summary-heading"
              className="text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Store Overview &amp; Live Stock Summary
            </h2>

            {/* Row 1: Medicine Stock Counts */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500">
                    Total Medicines
                  </p>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                    <Package className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-slate-900">
                  {summary.totalMedicines}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Listed in your public directory
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500">
                    In Stock Medicines
                  </p>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-emerald-700">
                  {summary.inStockMedicines}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Available for customers
                </p>
              </div>

              <div className="rounded-2xl border border-rose-200/80 bg-white p-5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500">
                    Out of Stock Medicines
                  </p>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                    <XCircle className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold text-rose-700">
                  {summary.outOfStockMedicines}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Needs restock or update
                </p>
              </div>
            </div>

            {/* Row 2: Compliance, Status & Timestamps */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-500">
                    Last Stock Updated
                  </p>
                  <Clock className="h-4 w-4 shrink-0 text-emerald-600" />
                </div>
                <p className="mt-2.5 text-sm font-bold text-slate-900">
                  {formatDateTimeIST(summary.lastStockUpdated)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  IST (India Standard Time)
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-500">
                    Store Status
                  </p>
                  <Store className="h-4 w-4 shrink-0 text-slate-500" />
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      summary.storeStatus === "Active"
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                        : "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        summary.storeStatus === "Active"
                          ? "bg-emerald-600"
                          : "bg-rose-600"
                      }`}
                    />
                    {summary.storeStatus}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {store.is_hospital_pharmacy
                    ? "Hospital Pharmacy Mode"
                    : `${store.category} Medical Store`}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-500">
                    Website Status
                  </p>
                  <Globe className="h-4 w-4 shrink-0 text-emerald-600" />
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      summary.websiteStatus === "Live"
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                        : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        summary.websiteStatus === "Live"
                          ? "bg-emerald-600"
                          : "bg-amber-600"
                      }`}
                    />
                    {summary.websiteStatus}
                  </span>
                </div>
                <p className="mt-1.5 truncate text-[11px] text-slate-500">
                  Public URL: /{store.slug}
                </p>
              </div>

              <div
                className={`rounded-2xl border p-4 shadow-2xs ${
                  summary.isStockUpdateOverdue
                    ? "border-amber-300 bg-amber-50/50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-600">
                    Stock Update Due Date
                  </p>
                  <CalendarClock
                    className={`h-4 w-4 shrink-0 ${
                      summary.isStockUpdateOverdue
                        ? "text-amber-700"
                        : "text-emerald-600"
                    }`}
                  />
                </div>
                <p
                  className={`mt-2.5 text-sm font-bold ${
                    summary.isStockUpdateOverdue
                      ? "text-amber-900"
                      : "text-slate-900"
                  }`}
                >
                  {formatDateOnlyIST(summary.stockUpdateDueDate)}
                </p>
                <p
                  className={`mt-1 text-[11px] font-medium ${
                    summary.isStockUpdateOverdue
                      ? "text-amber-800"
                      : "text-slate-500"
                  }`}
                >
                  {summary.isStockUpdateOverdue
                    ? "Overdue — please update stock"
                    : `Every ${summary.updateThresholdDays} days cycle`}
                </p>
              </div>
            </div>
          </section>

          {/* 6 Scoped Store Owner Management Modules */}
          <section
            aria-labelledby="owner-modules-heading"
            className="space-y-3"
          >
            <h2
              id="owner-modules-heading"
              className="text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Your Store Management Modules
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {OWNER_MODULES.filter((mod) =>
                hasStoreOwnerPermission(context, mod.permission)
              ).map((mod) => {
                const Icon = mod.icon;
                return (
                  <Link
                    key={mod.permission}
                    href={mod.href}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-emerald-300 hover:shadow-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 transition group-hover:bg-emerald-600 group-hover:text-white">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {mod.statusLabel}
                        </span>
                      </div>

                      <h3 className="mt-3.5 text-sm font-bold text-slate-900 group-hover:text-emerald-700">
                        {mod.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {mod.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={<LoadingIndicator message="Loading admin dashboard..." />}
    >
      <AdminDashboardContent />
    </Suspense>
  );
}