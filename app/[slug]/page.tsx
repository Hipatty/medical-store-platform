import { Suspense } from "react";
import Link from "next/link";
import { Store, ArrowLeft } from "lucide-react";
import LoadingIndicator from "@/components/ui/LoadingIndicator";

interface StorePageProps {
  params: Promise<{
    slug: string;
  }>;
}

async function StoreRouteContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="medical-card p-6 sm:p-8 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-medical-green-50 text-medical-green-600">
        <Store className="h-7 w-7" />
      </div>

      <h1 className="mt-4 text-xl font-bold text-slate-900 sm:text-2xl">
        Dynamic Store Route Ready
      </h1>

      <p className="mt-2 text-sm text-slate-600">
        Active Store URL Slug:{" "}
        <span className="rounded-md bg-medical-blue-50 px-2.5 py-1 font-mono text-xs font-semibold text-medical-blue-700">
          /{slug}
        </span>
      </p>

      <p className="mt-3 text-xs text-slate-500">
        Phase 2 mein yahan is medical store ki complete public website,
        pharmacist details, aur live medicine stock dikhega.
      </p>

      <div className="mt-6">
        <Link href="/" className="btn-outline w-full sm:w-auto">
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default function StorePublicPage({ params }: StorePageProps) {
  return (
    <main className="min-h-screen bg-slate-50/50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Suspense
          fallback={<LoadingIndicator message="Loading store details..." />}
        >
          <StoreRouteContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}