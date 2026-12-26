"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Cookie,
  Database,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface PrivacyPolicyContentProps {
  slug: string;
  storeName: string;
  fullAddress: string;
  phone: string;
  whatsapp: string | null;
}

function buildTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

function buildWhatsAppHref(whatsappNumber: string | null): string | null {
  if (!whatsappNumber) return null;
  const digits = whatsappNumber.replace(/\D/g, "");
  if (!digits) return null;
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${formatted}`;
}

export default function PrivacyPolicyContent({
  slug,
  storeName,
  fullAddress,
  phone,
  whatsapp,
}: PrivacyPolicyContentProps) {
  const { t } = useLanguage();
  const whatsappUrl = buildWhatsAppHref(whatsapp);

  const policySections = [
    {
      icon: Database,
      title: t.privacyPolicy.dataCollectionTitle,
      body: t.privacyPolicy.dataCollectionBody,
    },
    {
      icon: Phone,
      title: t.privacyPolicy.contactUsageTitle,
      body: t.privacyPolicy.contactUsageBody,
    },
    {
      icon: UserCheck,
      title: t.privacyPolicy.pharmacistConsentTitle,
      body: t.privacyPolicy.pharmacistConsentBody,
    },
    {
      icon: Cookie,
      title: t.privacyPolicy.cookiesTitle,
      body: t.privacyPolicy.cookiesBody,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Back Link */}
      <div>
        <Link
          href={`/${slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.privacyPolicy.backToStore}</span>
        </Link>
      </div>

      {/* Main Card */}
      <article className="medical-card p-5 sm:p-8">
        <div className="border-b border-slate-100 pb-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t.privacyPolicy.badge}
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {t.privacyPolicy.heading} — {storeName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {t.privacyPolicy.subheading}
          </p>
        </div>

        {/* Policy Sections 1 to 4 */}
        <div className="mt-6 space-y-5">
          {policySections.map((section) => {
            const Icon = section.icon;
            return (
              <section
                key={section.title}
                className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                      {section.title}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {section.body}
                    </p>
                  </div>
                </div>
              </section>
            );
          })}

          {/* Section 5: Data Deletion Contact */}
          <section className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <Trash2 className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  {t.privacyPolicy.dataDeletionTitle}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                  {t.privacyPolicy.dataDeletionBody}
                </p>

                <div className="mt-4 space-y-2 rounded-lg border border-emerald-200/80 bg-white p-3.5 text-xs sm:text-sm">
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="font-medium text-slate-500">
                      {t.privacyPolicy.phoneLabel}:
                    </span>
                    <a
                      href={buildTelHref(phone)}
                      className="font-semibold text-slate-900 hover:text-emerald-700"
                    >
                      {phone}
                    </a>
                  </p>

                  {whatsapp && whatsappUrl && (
                    <p className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="font-medium text-slate-500">
                        {t.privacyPolicy.whatsappLabel}:
                      </span>
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-emerald-700 hover:underline"
                      >
                        {whatsapp}
                      </a>
                    </p>
                  )}

                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>
                      <span className="font-medium text-slate-500">
                        {t.privacyPolicy.addressLabel}:{" "}
                      </span>
                      <span className="text-slate-800">{fullAddress}</span>
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </article>
    </div>
  );
}