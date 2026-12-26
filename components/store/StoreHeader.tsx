"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Menu, Phone, Store, X } from "lucide-react";
import type { StoreCategory } from "@/types/store";
import StoreCategoryBadge from "@/components/store/StoreCategoryBadge";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface StoreHeaderProps {
  slug: string;
  storeName: string;
  category: StoreCategory;
  logoUrl: string | null;
  phone: string;
  isHospitalPharmacy?: boolean;
}

export default function StoreHeader({
  slug,
  storeName,
  category,
  logoUrl,
  phone,
  isHospitalPharmacy = false,
}: StoreHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { lang, toggleLang, t } = useLanguage();

  const basePath = `/${slug}`;
  const cleanPhone = phone.replace(/\s+/g, "");

  const navLinks = [
    { label: t.nav.home, href: basePath },
    { label: t.nav.medicines, href: `${basePath}/medicines` },
    { label: t.nav.licences, href: `${basePath}#licences` },
    { label: t.nav.pharmacists, href: `${basePath}#pharmacists` },
    { label: t.nav.timingsLocation, href: `${basePath}#contact` },
  ];

  const isLinkActive = (href: string) => {
    if (href === basePath) return pathname === basePath;
    if (href.includes("#")) return false;
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Store Logo + Store Name + Category */}
        <Link
          href={basePath}
          className="flex min-w-0 items-center gap-3 focus:outline-none"
        >
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt={`${storeName} logo`}
              width={44}
              height={44}
              sizes="44px"
              priority
              className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
              <Store className="h-5 w-5" />
            </div>
          )}

          <div className="min-w-0">
            <p className="truncate text-base font-bold text-slate-900 sm:text-lg">
              {storeName}
            </p>
            <StoreCategoryBadge
              category={category}
              isHospitalPharmacy={isHospitalPharmacy}
              size="sm"
              className="mt-0.5"
            />
          </div>
        </Link>

        {/* Center: Desktop Navigation Links */}
        <nav
          aria-label="Store navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {navLinks.map((link) => {
            const active = isLinkActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Language Toggle + Contact Button + Mobile Menu Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={
              lang === "en" ? "Switch to Hindi" : "Switch to English"
            }
            title={lang === "en" ? "हिंदी में देखें" : "View in English"}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Languages className="h-3.5 w-3.5 text-emerald-700" />
            <span>{lang === "en" ? "हिं" : "EN"}</span>
          </button>

          <a
            href={`tel:${cleanPhone}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Phone className="h-4 w-4" />
            <span className="hidden sm:inline">{t.nav.contact}</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100 md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col space-y-1">
            {navLinks.map((link) => {
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <a
              href={`tel:${cleanPhone}`}
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <Phone className="h-4 w-4" />
              {t.nav.callStore} ({phone})
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}