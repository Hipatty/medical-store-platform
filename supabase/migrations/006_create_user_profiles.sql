-- ============================================================================
-- Phase 1, Task 2.7: Create user_profiles table + Role Helpers + Trigger + RLS
-- ============================================================================

-- 1. Create user_profiles table (All 7 columns)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'Store Owner' CHECK (role IN ('Super Admin', 'Store Owner')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Indexes for fast lookup by auth_user_id and role
CREATE INDEX IF NOT EXISTS idx_user_profiles_auth_user_id
  ON public.user_profiles(auth_user_id);

CREATE INDEX IF NOT EXISTS idx_user_profiles_role
  ON public.user_profiles(role);

-- 3. Auto-update updated_at trigger (reuses handle_updated_at from 001)
DROP TRIGGER IF EXISTS set_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER set_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. Security Definer Helper Functions (RLS recursion se bachne ke liye)
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE auth_user_id = auth.uid()
      AND role = 'Super Admin'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT AS $$
  SELECT role
  FROM public.user_profiles
  WHERE auth_user_id = auth.uid()
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- 5. Enable Row Level Security (RLS)
-- NOTE: Public visitors (anon) ko koi access nahi hai
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Policy 1: Logged-in user sirf apna profile dekh sakta hai
DROP POLICY IF EXISTS "Users can view their own profile" ON public.user_profiles;
CREATE POLICY "Users can view their own profile"
  ON public.user_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = auth_user_id);

-- Policy 2: Super Admin sabhi users ke profiles dekh sakta hai
DROP POLICY IF EXISTS "Super Admins can view all profiles" ON public.user_profiles;
CREATE POLICY "Super Admins can view all profiles"
  ON public.user_profiles
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());

-- Policy 3: Naya signup user sirf 'Store Owner' role ke saath apna profile bana sakta hai
DROP POLICY IF EXISTS "Users can create their own Store Owner profile" ON public.user_profiles;
CREATE POLICY "Users can create their own Store Owner profile"
  ON public.user_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = auth_user_id
    AND role = 'Store Owner'
  );

-- Policy 4: User apna profile (jaise full_name) update kar sakta hai, par apna role nahi badal sakta
DROP POLICY IF EXISTS "Users can update their own profile without changing role" ON public.user_profiles;
CREATE POLICY "Users can update their own profile without changing role"
  ON public.user_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = auth_user_id)
  WITH CHECK (
    auth.uid() = auth_user_id
    AND role = public.get_current_user_role()
  );

-- Policy 5: Super Admin kisi bhi user ka profile create, update ya delete kar sakta hai
DROP POLICY IF EXISTS "Super Admins can manage all profiles" ON public.user_profiles;
CREATE POLICY "Super Admins can manage all profiles"
  ON public.user_profiles
  FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());