"use client";

import Link from "next/link";
import { Phone, X } from "lucide-react";
import type { NavLinkItem } from "./NavigationBar";

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
  links: NavLinkItem[];
  phone?: string;
  storeName?: string;
}

export default function MobileNavigation({
  isOpen,
  onClose,
  links,
  phone,
  storeName = "MedStore Platform",
}: MobileNavigationProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      {/* Dark Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-down Mobile Menu Panel */}
      <div className="relative z-10 mx-3 mt-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <span className="truncate text-sm font-bold text-slate-900">
            {storeName}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-3 flex flex-col gap-1" aria-label="Mobile navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={onClose}
              className="rounded-xl px-3.5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-medical-green-50 hover:text-medical-green-700 active:bg-medical-green-100"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {phone && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <a
              href={`tel:${phone}`}
              onClick={onClose}
              className="btn-primary w-full"
            >
              <Phone className="h-4 w-4" />
              Call Store ({phone})
            </a>
          </div>
        )}
      </div>
    </div>
  );
}