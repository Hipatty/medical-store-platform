-- ============================================================================
-- Phase 1, Task 2.6: Create stock_upload_history table + Indexes + RLS
-- ============================================================================

-- 1. Create stock_upload_history table (All 10 columns)
CREATE TABLE IF NOT EXISTS public.stock_upload_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.store_profile(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  total_records INTEGER NOT NULL DEFAULT 0 CHECK (total_records >= 0),
  valid_records INTEGER NOT NULL DEFAULT 0 CHECK (valid_records >= 0),
  invalid_records INTEGER NOT NULL DEFAULT 0 CHECK (invalid_records >= 0),
  upload_mode TEXT NOT NULL CHECK (upload_mode IN ('Replace', 'Merge')),
  upload_status TEXT NOT NULL CHECK (upload_status IN ('Success', 'Failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Indexes for fast lookup & latest-first history sorting
CREATE INDEX IF NOT EXISTS idx_stock_upload_history_store_id
  ON public.stock_upload_history(store_id);

CREATE INDEX IF NOT EXISTS idx_stock_upload_history_store_created
  ON public.stock_upload_history(store_id, created_at DESC);

-- 3. Enable Row Level Security (RLS)
-- NOTE: Public visitors ko koi access nahi hai; sirf Store Owner apna log dekh aur add kar sakta hai
ALTER TABLE public.stock_upload_history ENABLE ROW LEVEL SECURITY;

-- Policy 1: Store owner sirf apne store ki upload history dekh sakta hai
DROP POLICY IF EXISTS "Owners can view their own store upload history" ON public.stock_upload_history;
CREATE POLICY "Owners can view their own store upload history"
  ON public.stock_upload_history
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = stock_upload_history.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 2: Store owner sirf apne store aur apni user ID se upload record insert kar sakta hai
DROP POLICY IF EXISTS "Owners can insert upload history for their own store" ON public.stock_upload_history;
CREATE POLICY "Owners can insert upload history for their own store"
  ON public.stock_upload_history
  FOR INSERT
  TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = stock_upload_history.store_id
        AND sp.owner_id = auth.uid()
    )
  );