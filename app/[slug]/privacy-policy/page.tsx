import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getStoreBySlug } from "@/lib/supabase/storeQueries";
import LoadingIndicator from "@/components/ui/LoadingIndicator";
import PrivacyPolicyContent from "@/components/store/PrivacyPolicyContent";

interface StorePrivacyPolicyPageProps {
  params: Promise<{ slug: string }>;
}

async function StorePrivacyPolicyLoader({
  params,
}: StorePrivacyPolicyPageProps) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);

  if (!store) {
    notFound();
  }

  const fullAddress = `${store.address}, ${store.city}, ${store.district}, ${store.state} - ${store.pincode}`;

  return (
    <PrivacyPolicyContent
      slug={store.slug}
      storeName={store.store_name}
      fullAddress={fullAddress}
      phone={store.phone}
      whatsapp={store.whatsapp}
    />
  );
}

export default function StorePrivacyPolicyPage({
  params,
}: StorePrivacyPolicyPageProps) {
  return (
    <Suspense fallback={<LoadingIndicator message="Loading privacy policy..." />}>
      <StorePrivacyPolicyLoader params={params} />
    </Suspense>
  );
}