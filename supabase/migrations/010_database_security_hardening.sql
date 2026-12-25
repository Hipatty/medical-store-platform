-- ============================================================================
-- Phase 1, Task 2.11: Database Security Hardening (Defense-in-Depth)
-- ============================================================================

-- 1. Ensure RLS is strictly ENABLED on all 7 tables
ALTER TABLE public.store_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_licences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_upload_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_members ENABLE ROW LEVEL SECURITY;

-- 2. Public users (anon) database mein koi bhi change (INSERT/UPDATE/DELETE) na kar sakein
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon;

-- 3. Private tables par public (anon) ka direct SELECT bhi block kar dein
--    (PTR / purchase price, upload logs, user emails, aur store members kabhi leak nahi honge)
REVOKE SELECT ON public.medicines FROM anon;
REVOKE SELECT ON public.stock_upload_history FROM anon;
REVOKE SELECT ON public.user_profiles FROM anon;
REVOKE SELECT ON public.store_members FROM anon;

-- 4. Public (anon) sirf published store tables aur safe public_medicines view hi padh sakega
GRANT SELECT ON public.store_profile TO anon;
GRANT SELECT ON public.store_licences TO anon;
GRANT SELECT ON public.pharmacists TO anon;
GRANT SELECT ON public.public_medicines TO anon, authenticated;

-- 5. Safe view par kisi bhi write action ko block karein
REVOKE INSERT, UPDATE, DELETE ON public.public_medicines FROM anon, authenticated;