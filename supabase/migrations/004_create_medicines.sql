-- ============================================================================
-- Phase 1, Task 2.5: Create medicines table + Triggers + Indexes + RLS + Safe Public View
-- ============================================================================

-- 1. Create medicines table (All 15 columns)
CREATE TABLE IF NOT EXISTS public.medicines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.store_profile(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL,
  generic_name TEXT NOT NULL,
  manufacturer TEXT,
  strength TEXT,
  dosage_form TEXT,
  pack_size TEXT,
  category TEXT NOT NULL DEFAULT 'Human' CHECK (category IN ('Human', 'Veterinary')),
  stock_status TEXT NOT NULL DEFAULT 'In Stock' CHECK (stock_status IN ('In Stock', 'Out of Stock')),
  mrp NUMERIC(10, 2) CHECK (mrp IS NULL OR mrp >= 0),
  ptr NUMERIC(10, 2) CHECK (ptr IS NULL OR ptr >= 0),
  ptc NUMERIC(10, 2) CHECK (ptc IS NULL OR ptc >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Indexes for fast medicine search & filtering
CREATE INDEX IF NOT EXISTS idx_medicines_store_id
  ON public.medicines(store_id);

CREATE INDEX IF NOT EXISTS idx_medicines_store_status
  ON public.medicines(store_id, stock_status);

CREATE INDEX IF NOT EXISTS idx_medicines_store_category
  ON public.medicines(store_id, category);

CREATE INDEX IF NOT EXISTS idx_medicines_brand_name
  ON public.medicines(LOWER(brand_name));

CREATE INDEX IF NOT EXISTS idx_medicines_generic_name
  ON public.medicines(LOWER(generic_name));

-- 3. Auto-update updated_at trigger (reuses handle_updated_at from 001)
DROP TRIGGER IF EXISTS set_medicines_updated_at ON public.medicines;
CREATE TRIGGER set_medicines_updated_at
  BEFORE UPDATE ON public.medicines
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. Auto-update store_profile.stock_updated_at whenever medicines change
CREATE OR REPLACE FUNCTION public.update_store_stock_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.store_profile
    SET stock_updated_at = NOW()
    WHERE id = OLD.store_id;
    RETURN OLD;
  ELSE
    UPDATE public.store_profile
    SET stock_updated_at = NOW()
    WHERE id = NEW.store_id;
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_update_store_stock_timestamp ON public.medicines;
CREATE TRIGGER trigger_update_store_stock_timestamp
  AFTER INSERT OR UPDATE OR DELETE ON public.medicines
  FOR EACH ROW
  EXECUTE FUNCTION public.update_store_stock_timestamp();

-- 5. Enable Row Level Security (RLS) on medicines
-- NOTE: Direct access sirf Store Owner ko diya gaya hai taaki PTR / internal rates public na hon
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;

-- Policy 1: Store owner apne store ki saari medicines (MRP, PTR, PTC sab) dekh sakta hai
DROP POLICY IF EXISTS "Owners can view their own store medicines" ON public.medicines;
CREATE POLICY "Owners can view their own store medicines"
  ON public.medicines
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = medicines.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 2: Store owner sirf apne store mein medicine add kar sakta hai
DROP POLICY IF EXISTS "Owners can insert medicines for their own store" ON public.medicines;
CREATE POLICY "Owners can insert medicines for their own store"
  ON public.medicines
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = medicines.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 3: Store owner sirf apne store ki medicines update kar sakta hai
DROP POLICY IF EXISTS "Owners can update their own store medicines" ON public.medicines;
CREATE POLICY "Owners can update their own store medicines"
  ON public.medicines
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = medicines.store_id
        AND sp.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = medicines.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 4: Store owner sirf apne store ki medicines delete kar sakta hai
DROP POLICY IF EXISTS "Owners can delete their own store medicines" ON public.medicines;
CREATE POLICY "Owners can delete their own store medicines"
  ON public.medicines
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = medicines.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- 6. Safe Public View: Public website isi view se stock padhegi (PTR strictly hidden!)
CREATE OR REPLACE VIEW public.public_medicines AS
SELECT
  m.id,
  m.store_id,
  m.brand_name,
  m.generic_name,
  m.manufacturer,
  m.strength,
  m.dosage_form,
  m.pack_size,
  m.category,
  m.stock_status,
  m.mrp,
  CASE
    WHEN sp.is_hospital_pharmacy = true THEN m.ptc
    ELSE NULL
  END AS ptc,
  m.updated_at
FROM public.medicines m
INNER JOIN public.store_profile sp ON sp.id = m.store_id
WHERE sp.is_active = true;

-- Public visitors (anon + logged-in users) sirf is safe view ko read kar sakte hain
GRANT SELECT ON public.public_medicines TO anon, authenticated;