-- ============================================================================
-- Phase 1, Task 2.8: Create store_members table + Indexes + RLS
-- ============================================================================

-- 1. Create store_members table (All 5 columns)
CREATE TABLE IF NOT EXISTS public.store_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES public.store_profile(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'Owner' CHECK (role IN ('Owner', 'Manager', 'Staff')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Ek hi store mein same user dobara add na ho
  CONSTRAINT unique_store_member UNIQUE (store_id, user_id)
);

-- 2. Indexes for fast lookup by store_id and user_id
CREATE INDEX IF NOT EXISTS idx_store_members_store_id
  ON public.store_members(store_id);

CREATE INDEX IF NOT EXISTS idx_store_members_user_id
  ON public.store_members(user_id);

-- 3. Enable Row Level Security (RLS)
-- NOTE: Public visitors (anon) ko koi access nahi hai
ALTER TABLE public.store_members ENABLE ROW LEVEL SECURITY;

-- Policy 1: Logged-in user apni khud ki store memberships dekh sakta hai
DROP POLICY IF EXISTS "Users can view their own store memberships" ON public.store_members;
CREATE POLICY "Users can view their own store memberships"
  ON public.store_members
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy 2: Store owner apne store ke sabhi members dekh sakta hai
DROP POLICY IF EXISTS "Store owners can view their store members" ON public.store_members;
CREATE POLICY "Store owners can view their store members"
  ON public.store_members
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_members.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 3: Store owner apne store mein naye members add kar sakta hai
DROP POLICY IF EXISTS "Store owners can insert members for their store" ON public.store_members;
CREATE POLICY "Store owners can insert members for their store"
  ON public.store_members
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_members.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 4: Store owner apne store ke members ka role update kar sakta hai
DROP POLICY IF EXISTS "Store owners can update members of their store" ON public.store_members;
CREATE POLICY "Store owners can update members of their store"
  ON public.store_members
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_members.store_id
        AND sp.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_members.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 5: Store owner apne store ke members remove kar sakta hai
DROP POLICY IF EXISTS "Store owners can delete members of their store" ON public.store_members;
CREATE POLICY "Store owners can delete members of their store"
  ON public.store_members
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = store_members.store_id
        AND sp.owner_id = auth.uid()
    )
  );

-- Policy 6: Super Admin sabhi stores ke members manage kar sakta hai
DROP POLICY IF EXISTS "Super Admins can manage all store members" ON public.store_members;
CREATE POLICY "Super Admins can manage all store members"
  ON public.store_members
  FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());