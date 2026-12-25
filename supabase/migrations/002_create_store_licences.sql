-- ============================================================================
-- Phase 1, Task 2.3: Create store_licences table + Trigger + Indexes + RLS
-- ============================================================================

-- 1. Create store_licences table (All 10 columns)
CREATE TABLE IF NOT EXISTS public.store_licences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.store_profile(id) ON DELETE CASCADE,
  licence_number TEXT NOT NULL,
  licence_type TEXT NOT NULL,
  licence_holder_name TEXT NOT NULL,
  issue_date DATE,
  validity_details TEXT,
  retention_details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Ek hi store mein same licence number dobara add na ho
  CONSTRAINT unique_store_licence_number UNIQUE (store_id, licence_number)
);

-- 2. Index for fast lookup by store_id
CREATE INDEX IF NOT EXISTS idx_store_licences_store_id
  ON public.store_licences(store_id);

-- 3. Auto-update updated_at trigger (reuses handle_updated_at from 001)
DROP TRIGGER IF EXISTS set_store_licences_updated_at ON public.store_licences;
CREATE TRIGGER set_store_licences_updated_at
  BEFORE UPDATE ON public.store_licences
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.store_licences ENABLE ROW LEVEL SECURITY;

-- Policy 1: Public visitors active stores ke licences dekh sakte hain
DROP POLICY IF EXISTS "Public can view licences of active stores" ON public.store_licences;
CREATE POLICY "Public can view licences of active stores"
  ON public.store_licences
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_licences.store_id
        AND sp.is_active = true
    )
  );

-- Policy 2: Store owner apne store ke saare licences dekh sakta hai
DROP POLICY IF EXISTS "Owners can view their own store licences" ON public.store_licences;
CREATE POLICY "Owners can view their own store licences"
  ON public.store_licences
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_licences.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 3: Store owner sirf apne store ke liye naya licence add kar sakta hai
DROP POLICY IF EXISTS "Owners can insert licences for their own store" ON public.store_licences;
CREATE POLICY "Owners can insert licences for their own store"
  ON public.store_licences
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_licences.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 4: Store owner sirf apne store ke licences update kar sakta hai
DROP POLICY IF EXISTS "Owners can update their own store licences" ON public.store_licences;
CREATE POLICY "Owners can update their own store licences"
  ON public.store_licences
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_licences.store_id
        AND sp.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_licences.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 5: Store owner sirf apne store ke licences delete kar sakta hai
DROP POLICY IF EXISTS "Owners can delete their own store licences" ON public.store_licences;
CREATE POLICY "Owners can delete their own store licences"
  ON public.store_licences
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_licences.store_id
        AND sp.owner_id = auth.uid()
    )
  );