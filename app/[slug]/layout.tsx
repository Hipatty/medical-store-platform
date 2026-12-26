import { Suspense } from "react";
import type { Metadata } from "next";
import { getStoreBySlug } from "@/lib/supabase/storeQueries";
import StoreHeader from "@/components/store/StoreHeader";
import StoreFooter from "@/components/layout/StoreFooter";
import { LanguageProvider } from "@/components/providers/LanguageProvider";

export const instant = false;

interface StoreLayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) {
    return {
      title: "Medical Store Not Found",
      description: "The requested medical store page is not available.",
    };
  }

  return {
    title: `${store.store_name} — ${store.city}, ${store.district}`,
    description: `${store.store_name} (${store.category} Pharmacy) located at ${store.address}, ${store.city}, ${store.state} - ${store.pincode}. Check store timings, drug licences, registered pharmacist, and medicine availability.`,
  };
}

async function StoreHeaderLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) {
    return null;
  }

  return (
    <StoreHeader
      slug={store.slug}
      storeName={store.store_name}
      category={store.category}
      logoUrl={store.logo_url}
      phone={store.phone}
      isHospitalPharmacy={store.is_hospital_pharmacy}
    />
  );
}

async function StoreFooterLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) {
    return null;
  }

  const fullAddress = `${store.address}, ${store.city}, ${store.district}, ${store.state} - ${store.pincode}`;
  const timings =
    store.opening_time && store.closing_time
      ? `${store.opening_time} - ${store.closing_time}`
      : store.opening_time || store.closing_time || null;

  return (
    <StoreFooter
      slug={store.slug}
      storeName={store.store_name}
      fullAddress={fullAddress}
      phone={store.phone}
      whatsapp={store.whatsapp}
      timings={timings}
      licences={store.store_licences}
      emergencyPhone={
        (store as { emergency_phone?: string | null }).emergency_phone ?? null
      }
      lastUpdatedAt={store.updated_at ?? store.stock_updated_at ?? null}
      showPlatformBranding={
        (store as { show_platform_branding?: boolean | null })
          .show_platform_branding ?? null
      }
    />
  );
}

function StoreHeaderSkeleton() {
  return (
    <div className="h-[68px] border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 animate-pulse rounded-xl bg-slate-200" />
          <div className="space-y-1.5">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
        <div className="h-9 w-24 animate-pulse rounded-lg bg-slate-200" />
      </div>
    </div>
  );
}

export default function StoreLayout({ children, params }: StoreLayoutProps) {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <Suspense fallback={<StoreHeaderSkeleton />}>
          <StoreHeaderLoader params={params} />
        </Suspense>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        <Suspense fallback={null}>
          <StoreFooterLoader params={params} />
        </Suspense>
      </div>
    </LanguageProvider>
  );
}