-- ============================================================================
-- Phase 1, Task 2.10: Enforce Relationships, Auto-Member Sync & Multi-User RLS
-- ============================================================================

-- 1. Trigger: Naya store bante hi owner automatically store_members mein add ho jayega
CREATE OR REPLACE FUNCTION public.handle_new_store_owner_member()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.store_members (store_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'Owner')
  ON CONFLICT (store_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_auto_add_owner_to_store_members ON public.store_profile;
CREATE TRIGGER trigger_auto_add_owner_to_store_members
  AFTER INSERT ON public.store_profile
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_store_owner_member();

-- 2. Helper Function: Check karega ki user is store ka Owner, Member, ya Super Admin hai
CREATE OR REPLACE FUNCTION public.is_store_authorized_user(target_store_id UUID)
RETURNS BOOLEAN AS $$
  SELECT (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id = target_store_id
        AND sp.owner_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.store_members sm
      WHERE sm.store_id = target_store_id
        AND sm.user_id = auth.uid()
    )
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- ============================================================================
-- 3. Upgrade RLS Policies: One Store -> Multiple Authorized Users support
-- ============================================================================

-- A) store_profile: Authorized users (Owner + Members + Super Admin) view/update kar sakte hain
DROP POLICY IF EXISTS "Owners can view their own stores" ON public.store_profile;
CREATE POLICY "Authorized users can view their stores"
  ON public.store_profile
  FOR SELECT
  TO authenticated
  USING (public.is_store_authorized_user(id));

DROP POLICY IF EXISTS "Owners can update their own store" ON public.store_profile;
CREATE POLICY "Authorized users can update their stores"
  ON public.store_profile
  FOR UPDATE
  TO authenticated
  USING (public.is_store_authorized_user(id))
  WITH CHECK (public.is_store_authorized_user(id));

DROP POLICY IF EXISTS "Owners can delete their own store" ON public.store_profile;
CREATE POLICY "Owners or Super Admins can delete store"
  ON public.store_profile
  FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id OR public.is_super_admin());

-- B) store_licences: Authorized users full manage kar sakte hain
DROP POLICY IF EXISTS "Owners can view their own store licences" ON public.store_licences;
DROP POLICY IF EXISTS "Owners can insert licences for their own store" ON public.store_licences;
DROP POLICY IF EXISTS "Owners can update their own store licences" ON public.store_licences;
DROP POLICY IF EXISTS "Owners can delete their own store licences" ON public.store_licences;

CREATE POLICY "Authorized users can manage store licences"
  ON public.store_licences
  FOR ALL
  TO authenticated
  USING (public.is_store_authorized_user(store_id))
  WITH CHECK (public.is_store_authorized_user(store_id));

-- C) pharmacists: Authorized users full manage kar sakte hain
DROP POLICY IF EXISTS "Owners can view their own store pharmacists" ON public.pharmacists;
DROP POLICY IF EXISTS "Owners can insert pharmacists for their own store" ON public.pharmacists;
DROP POLICY IF EXISTS "Owners can update their own store pharmacists" ON public.pharmacists;
DROP POLICY IF EXISTS "Owners can delete their own store pharmacists" ON public.pharmacists;

CREATE POLICY "Authorized users can manage store pharmacists"
  ON public.pharmacists
  FOR ALL
  TO authenticated
  USING (public.is_store_authorized_user(store_id))
  WITH CHECK (public.is_store_authorized_user(store_id));

-- D) medicines: Authorized users full manage kar sakte hain (PTR still hidden from public!)
DROP POLICY IF EXISTS "Owners can view their own store medicines" ON public.medicines;
DROP POLICY IF EXISTS "Owners can insert medicines for their own store" ON public.medicines;
DROP POLICY IF EXISTS "Owners can update their own store medicines" ON public.medicines;
DROP POLICY IF EXISTS "Owners can delete their own store medicines" ON public.medicines;

CREATE POLICY "Authorized users can manage store medicines"
  ON public.medicines
  FOR ALL
  TO authenticated
  USING (public.is_store_authorized_user(store_id))
  WITH CHECK (public.is_store_authorized_user(store_id));

-- E) stock_upload_history: Authorized users view & insert kar sakte hain
DROP POLICY IF EXISTS "Owners can view their own store upload history" ON public.stock_upload_history;
CREATE POLICY "Authorized users can view store upload history"
  ON public.stock_upload_history
  FOR SELECT
  TO authenticated
  USING (public.is_store_authorized_user(store_id));

DROP POLICY IF EXISTS "Owners can insert upload history for their own store" ON public.stock_upload_history;
CREATE POLICY "Authorized users can insert store upload history"
  ON public.stock_upload_history
  FOR INSERT
  TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND public.is_store_authorized_user(store_id)
  );