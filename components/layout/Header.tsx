"use client";

import { useState } from "react";
import Link from "next/link";
import { Cross, Menu, Phone } from "lucide-react";
import NavigationBar, { type NavLinkItem } from "./NavigationBar";
import MobileNavigation from "./MobileNavigation";

interface HeaderProps {
  storeName?: string;
  categoryLabel?: string;
  logoUrl?: string;
  phone?: string;
  homeHref?: string;
  links?: NavLinkItem[];
}

const DEFAULT_LINKS: NavLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "Demo Store", href: "/balaji-medical" },
  { label: "Admin Login", href: "/admin/login" },
];

export default function Header({
  storeName = "MedStore Platform",
  categoryLabel,
  logoUrl,
  phone,
  homeHref = "/",
  links = DEFAULT_LINKS,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Store Logo & Name */}
          <Link
            href={homeHref}
            className="flex min-w-0 items-center gap-2.5 focus:outline-none"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`${storeName} logo`}
                className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-medical-green-600 text-white shadow-xs">
                <Cross className="h-5 w-5" />
              </div>
            )}

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900 sm:text-base">
                {storeName}
              </p>
              {categoryLabel && (
                <p className="truncate text-[11px] font-medium text-medical-green-700">
                  {categoryLabel}
                </p>
              )}
            </div>
          </Link>

          {/* Center: Desktop Navigation */}
          <NavigationBar links={links} className="hidden md:flex" />

          {/* Right: Call CTA & Mobile Menu Button */}
          <div className="flex shrink-0 items-center gap-2">
            {phone && (
              <a
                href={`tel:${phone}`}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-medical-green-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-medical-green-700"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Call Now</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <MobileNavigation
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        links={links}
        phone={phone}
        storeName={storeName}
      />
    </>
  );
}