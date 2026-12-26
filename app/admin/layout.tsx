import { Suspense, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";
import AdminSidebarShell from "@/components/admin/AdminSidebarShell";

interface AdminLayoutProps {
  children: ReactNode;
}

async function AdminLayoutLoader({ children }: AdminLayoutProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let storeName: string | null = null;
  let storeSlug: string | null = null;

  if (user) {
    const { data } = await supabase
      .from("store_profile")
      .select("store_name, slug")
      .eq("owner_id", user.id)
      .limit(1)
      .maybeSingle();

    if (data) {
      storeName = data.store_name;
      storeSlug = data.slug;
    }
  }

  return (
    <AdminSidebarShell
      storeName={storeName}
      storeSlug={storeSlug}
      userEmail={user?.email ?? null}
    >
      {children}
    </AdminSidebarShell>
  );
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 text-slate-900">
          {children}
        </div>
      }
    >
      <AdminLayoutLoader>{children}</AdminLayoutLoader>
    </Suspense>
  );
}