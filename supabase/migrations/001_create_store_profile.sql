-- ============================================================================
-- Phase 1, Task 2.2: Create store_profile table + Trigger + Indexes + RLS
-- ============================================================================

-- 1. Reusable function: har update par updated_at ko automatically update karega
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Create store_profile table (All 23 columns)
CREATE TABLE IF NOT EXISTS public.store_profile (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  store_name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  category TEXT NOT NULL DEFAULT 'Human' CHECK (category IN ('Human', 'Veterinary', 'Both')),
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'Uttar Pradesh',
  pincode TEXT NOT NULL CHECK (pincode ~ '^[0-9]{6}$'),
  phone TEXT NOT NULL,
  whatsapp TEXT,
  google_maps_url TEXT,
  opening_time TIME,
  closing_time TIME,
  weekly_hours JSONB NOT NULL DEFAULT '{}'::jsonb,
  emergency_contact TEXT,
  logo_url TEXT,
  is_hospital_pharmacy BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  stock_updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Indexes for fast multi-store queries
CREATE INDEX IF NOT EXISTS idx_store_profile_owner_id ON public.store_profile(owner_id);
CREATE INDEX IF NOT EXISTS idx_store_profile_city_district ON public.store_profile(city, district);
CREATE INDEX IF NOT EXISTS idx_store_profile_is_active ON public.store_profile(is_active);

-- 4. Auto-update updated_at trigger
DROP TRIGGER IF EXISTS set_store_profile_updated_at ON public.store_profile;
CREATE TRIGGER set_store_profile_updated_at
  BEFORE UPDATE ON public.store_profile
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.store_profile ENABLE ROW LEVEL SECURITY;

-- Policy 1: Public visitors (customers/inspectors) active stores dekh sakte hain
DROP POLICY IF EXISTS "Public can view active stores" ON public.store_profile;
CREATE POLICY "Public can view active stores"
  ON public.store_profile
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- Policy 2: Store owner apna store dekh sakta hai (chahe inactive hi kyun na ho)
DROP POLICY IF EXISTS "Owners can view their own stores" ON public.store_profile;
CREATE POLICY "Owners can view their own stores"
  ON public.store_profile
  FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_id);

-- Policy 3: Logged-in user sirf apne owner_id se naya store create kar sakta hai
DROP POLICY IF EXISTS "Owners can create their own store" ON public.store_profile;
CREATE POLICY "Owners can create their own store"
  ON public.store_profile
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

-- Policy 4: Store owner sirf apna hi store update kar sakta hai
DROP POLICY IF EXISTS "Owners can update their own store" ON public.store_profile;
CREATE POLICY "Owners can update their own store"
  ON public.store_profile
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- Policy 5: Store owner sirf apna hi store delete kar sakta hai
DROP POLICY IF EXISTS "Owners can delete their own store" ON public.store_profile;
CREATE POLICY "Owners can delete their own store"
  ON public.store_profile
  FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);