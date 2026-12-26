import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import LoadingIndicator from "@/components/ui/LoadingIndicator";

export const metadata: Metadata = {
  title: "Admin Login — Medical Store Portal",
  description:
    "Sign in to manage your medical store profile, licences, pharmacists, and live medicine stock.",
};

async function AdminLoginGate() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/admin/dashboard");
  }

  const enableEmailOtp =
    process.env.NEXT_PUBLIC_ENABLE_EMAIL_OTP?.toLowerCase() !== "false";

  return <AdminLoginForm enableEmailOtp={enableEmailOtp} />;
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 sm:px-6">
      <Suspense fallback={<LoadingIndicator message="Checking session..." />}>
        <AdminLoginGate />
      </Suspense>
    </main>
  );
}