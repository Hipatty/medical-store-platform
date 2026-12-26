"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  FileBadge2,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Pill,
  QrCode,
  Settings,
  ShieldCheck,
  Store,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const AUTH_ONLY_PATHS = [
  "/admin",
  "/admin/forgot-password",
  "/admin/reset-password",
];

const SIDEBAR_ITEMS = [
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Store Profile",
    href: "/admin/profile",
    icon: Store,
  },
  {
    label: "Licence Details",
    href: "/admin/licences",
    icon: FileBadge2,
  },
  {
    label: "Pharmacists",
    href: "/admin/pharmacists",
    icon: UserCheck,
  },
  {
    label: "Medicine Inventory",
    href: "/admin/medicines",
    icon: Pill,
  },
  {
    label: "Bulk Upload",
    href: "/admin/bulk-upload",
    icon: Upload,
  },
  {
    label: "Upload History",
    href: "/admin/upload-history",
    icon: History,
  },
  {
    label: "QR Poster",
    href: "/admin/qr-code",
    icon: QrCode,
  },
  {
    label: "Settings",
    href: "/admin/settings",
    icon: Settings,
  },
] as const;

interface AdminSidebarShellProps {
  storeName: string | null;
  storeSlug: string | null;
  userEmail: string | null;
  children: ReactNode;
}

export default function AdminSidebarShell({
  storeName,
  storeSlug,
  userEmail,
  children,
}: AdminSidebarShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  // Do not render sidebar on login, forgot-password, or reset-password pages
  const isAuthOnlyPage = AUTH_ONLY_PATHS.some(
    (p) => pathname === p || pathname === `${p}/`
  );

  if (isAuthOnlyPage) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await supabase.auth.signOut();
      setMobileOpen(false);
      router.replace("/admin");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand / Store Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              {storeName ?? "Store Admin"}
            </p>
            {userEmail && (
              <p className="truncate text-[11px] text-slate-500">{userEmail}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Admin sidebar navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/20"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? "text-emerald-700" : "text-slate-400"
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Actions: Public Store Link & Logout */}
      <div className="space-y-2 border-t border-slate-200 p-3">
        {storeSlug && (
          <Link
            href={`/${storeSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
          >
            <span>View Public Store</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoggingOut ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Logging out...</span>
            </>
          ) : (
            <>
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-slate-200">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Top Header Bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <p className="truncate text-sm font-bold text-slate-900">
            {storeName ?? "Store Admin"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open admin menu"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          <Menu className="h-4 w-4" />
          <span>Menu</span>
        </button>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
        >
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
          />
          <div className="relative z-50 h-full w-72 max-w-[82vw] border-r border-slate-200 bg-white shadow-xl">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Page Content */}
      <div className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </div>
    </div>
  );
}