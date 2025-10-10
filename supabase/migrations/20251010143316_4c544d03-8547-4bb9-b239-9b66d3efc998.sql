-- Fix: Create RPC function for public surat submission that bypasses RLS
CREATE OR REPLACE FUNCTION public.submit_public_surat(
  p_jenis_surat jenis_surat,
  p_penduduk_id uuid,
  p_keperluan text,
  p_pejabat_ttd text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_nomor_surat text;
  v_surat_id uuid;
  v_result json;
BEGIN
  -- Get next nomor surat
  SELECT public.get_next_surat_number(p_jenis_surat) INTO v_nomor_surat;
  
  -- Insert surat with NULL created_by for public submissions
  INSERT INTO public.surat (
    jenis_surat,
    nomor_surat,
    penduduk_id,
    keperluan,
    pejabat_ttd,
    created_by
  ) VALUES (
    p_jenis_surat,
    v_nomor_surat,
    p_penduduk_id,
    p_keperluan,
    p_pejabat_ttd,
    NULL  -- Allow NULL for public submissions
  )
  RETURNING id INTO v_surat_id;
  
  -- Return result as JSON
  SELECT json_build_object(
    'id', v_surat_id,
    'nomor_surat', v_nomor_surat
  ) INTO v_result;
  
  RETURN v_result;
END;
$$;

-- Make created_by nullable again to allow public submissions
ALTER TABLE public.surat ALTER COLUMN created_by DROP NOT NULL;
ALTER TABLE public.surat ALTER COLUMN created_by DROP DEFAULT;

-- Update RLS policies to handle both authenticated and public submissions
DROP POLICY IF EXISTS "Users can insert their own surat" ON public.surat;

CREATE POLICY "Users can insert surat"
ON public.surat
FOR INSERT
WITH CHECK (
  -- Allow if user is authenticated and owns the surat
  (created_by = auth.uid()) OR
  -- Allow if created_by is NULL (public submission)
  (created_by IS NULL)
);

-- Grant execute permission to authenticated and anonymous users
GRANT EXECUTE ON FUNCTION public.submit_public_surat TO anon, authenticated;