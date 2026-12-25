-- ============================================================================
-- Phase 1, Task 2.9: Create Supabase Storage Buckets + Validation + RLS
-- ============================================================================

-- 1. Create / Update Storage Buckets with MIME Type & File Size Limits
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'store-logos',
    'store-logos',
    true,
    2097152, -- 2 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'pharmacist-photos',
    'pharmacist-photos',
    true,
    2097152, -- 2 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'stock-imports',
    'stock-imports',
    false, -- PRIVATE bucket for original stock files
    5242880, -- 5 MB
    ARRAY[
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ============================================================================
-- 2. RLS Policies for PUBLIC buckets: store-logos & pharmacist-photos
--    Path format: <store_id>/<filename>
-- ============================================================================

-- Public visitors logos aur pharmacist photos dekh sakte hain
DROP POLICY IF EXISTS "Public can view store logos and pharmacist photos" ON storage.objects;
CREATE POLICY "Public can view store logos and pharmacist photos"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id IN ('store-logos', 'pharmacist-photos'));

-- Store owner sirf apne store_id folder mein logo/photo upload kar sakta hai
DROP POLICY IF EXISTS "Owners can upload store logos and pharmacist photos" ON storage.objects;
CREATE POLICY "Owners can upload store logos and pharmacist photos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('store-logos', 'pharmacist-photos')
    AND EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id::text = (storage.foldername(name))[1]
        AND sp.owner_id = auth.uid()
    )
  );

-- Store owner sirf apne store_id folder ki files update kar sakta hai
DROP POLICY IF EXISTS "Owners can update store logos and pharmacist photos" ON storage.objects;
CREATE POLICY "Owners can update store logos and pharmacist photos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('store-logos', 'pharmacist-photos')
    AND EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id::text = (storage.foldername(name))[1]
        AND sp.owner_id = auth.uid()
    )
  );

-- Store owner sirf apne store_id folder ki files delete kar sakta hai
DROP POLICY IF EXISTS "Owners can delete store logos and pharmacist photos" ON storage.objects;
CREATE POLICY "Owners can delete store logos and pharmacist photos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('store-logos', 'pharmacist-photos')
    AND EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id::text = (storage.foldername(name))[1]
        AND sp.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 3. RLS Policies for PRIVATE bucket: stock-imports
--    Public access COMPLETELY BLOCKED! Sirf Store Owner (ya Super Admin) access karega
-- ============================================================================

DROP POLICY IF EXISTS "Owners can view their own private stock imports" ON storage.objects;
CREATE POLICY "Owners can view their own private stock imports"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'stock-imports'
    AND (
      public.is_super_admin()
      OR EXISTS (
        SELECT 1
        FROM public.store_profile sp
        WHERE sp.id::text = (storage.foldername(name))[1]
          AND sp.owner_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Owners can upload their own private stock imports" ON storage.objects;
CREATE POLICY "Owners can upload their own private stock imports"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'stock-imports'
    AND EXISTS (
      SELECT 1
      FROM public.store_profile sp
      WHERE sp.id::text = (storage.foldername(name))[1]
        AND sp.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Owners can delete their own private stock imports" ON storage.objects;
CREATE POLICY "Owners can delete their own private stock imports"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'stock-imports'
    AND (
      public.is_super_admin()
      OR EXISTS (
        SELECT 1
        FROM public.store_profile sp
        WHERE sp.id::text = (storage.foldername(name))[1]
          AND sp.owner_id = auth.uid()
      )
    )
  );