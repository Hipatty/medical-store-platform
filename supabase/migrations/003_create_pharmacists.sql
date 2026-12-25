-- ============================================================================
-- Phase 1, Task 2.4: Create pharmacists table + Trigger + Indexes + RLS
-- ============================================================================

-- 1. Create pharmacists table (All 9 columns)
CREATE TABLE IF NOT EXISTS public.pharmacists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.store_profile(id) ON DELETE CASCADE,
  pharmacist_name TEXT NOT NULL,
  registration_number TEXT NOT NULL,
  council_name TEXT NOT NULL,
  photo_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Ek hi store mein same registration number duplicate na ho
  CONSTRAINT unique_store_pharmacist_reg UNIQUE (store_id, registration_number)
);

-- 2. Indexes for fast lookup by store_id and active status
CREATE INDEX IF NOT EXISTS idx_pharmacists_store_id
  ON public.pharmacists(store_id);

CREATE INDEX IF NOT EXISTS idx_pharmacists_store_active
  ON public.pharmacists(store_id, is_active);

-- 3. Auto-update updated_at trigger (reuses handle_updated_at from 001)
DROP TRIGGER IF EXISTS set_pharmacists_updated_at ON public.pharmacists;
CREATE TRIGGER set_pharmacists_updated_at
  BEFORE UPDATE ON public.pharmacists
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.pharmacists ENABLE ROW LEVEL SECURITY;

-- Policy 1: Public visitors sirf active stores ke active pharmacists dekh sakte hain
DROP POLICY IF EXISTS "Public can view active pharmacists of active stores" ON public.pharmacists;
CREATE POLICY "Public can view active pharmacists of active stores"
  ON public.pharmacists
  FOR SELECT
  TO anon, authenticated
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = pharmacists.store_id
        AND sp.is_active = true
    )
  );

-- Policy 2: Store owner apne store ke saare pharmacists (active + inactive) dekh sakta hai
DROP POLICY IF EXISTS "Owners can view their own store pharmacists" ON public.pharmacists;
CREATE POLICY "Owners can view their own store pharmacists"
  ON public.pharmacists
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = pharmacists.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 3: Store owner sirf apne store ke liye naya pharmacist add kar sakta hai
DROP POLICY IF EXISTS "Owners can insert pharmacists for their own store" ON public.pharmacists;
CREATE POLICY "Owners can insert pharmacists for their own store"
  ON public.pharmacists
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = pharmacists.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 4: Store owner sirf apne store ke pharmacists update kar sakta hai
DROP POLICY IF EXISTS "Owners can update their own store pharmacists" ON public.pharmacists;
CREATE POLICY "Owners can update their own store pharmacists"
  ON public.pharmacists
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = pharmacists.store_id
        AND sp.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = pharmacists.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 5: Store owner sirf apne store ke pharmacists delete kar sakta hai
DROP POLICY IF EXISTS "Owners can delete their own store pharmacists" ON public.pharmacists;
CREATE POLICY "Owners can delete their own store pharmacists"
  ON public.pharmacists
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = pharmacists.store_id
        AND sp.owner_id = auth.uid()
    )
  );