-- Fix the FOR UPDATE issue by using advisory locks instead
CREATE OR REPLACE FUNCTION public.submit_public_surat(
  p_jenis_surat jenis_surat, 
  p_penduduk_id uuid, 
  p_keperluan text, 
  p_pejabat_ttd text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_kode_surat TEXT;
  v_nomor_urut INT;
  v_bulan_romawi TEXT;
  v_tahun TEXT;
  v_nomor_surat TEXT;
  v_surat_id uuid;
  v_result json;
  v_lock_key BIGINT;
BEGIN
  -- Create a lock key based on jenis_surat, month, and year
  v_lock_key := hashtext(p_jenis_surat::text || '-' || 
                         EXTRACT(MONTH FROM CURRENT_DATE)::text || '-' || 
                         EXTRACT(YEAR FROM CURRENT_DATE)::text);
  
  -- Acquire advisory lock to prevent concurrent number generation
  PERFORM pg_advisory_xact_lock(v_lock_key);
  
  -- Determine letter code
  v_kode_surat := CASE p_jenis_surat
    WHEN 'SKTM' THEN '421'
    WHEN 'Domisili' THEN '470'
    WHEN 'Usaha' THEN '581'
    WHEN 'SKCK' THEN '145'
    WHEN 'N1' THEN '145'
    WHEN 'N2' THEN '145'
    WHEN 'N3' THEN '145'
    WHEN 'N4' THEN '145'
    WHEN 'N5' THEN '145'
  END;
  
  -- Get Roman numeral for current month
  v_bulan_romawi := CASE EXTRACT(MONTH FROM CURRENT_DATE)
    WHEN 1 THEN 'I'
    WHEN 2 THEN 'II'
    WHEN 3 THEN 'III'
    WHEN 4 THEN 'IV'
    WHEN 5 THEN 'V'
    WHEN 6 THEN 'VI'
    WHEN 7 THEN 'VII'
    WHEN 8 THEN 'VIII'
    WHEN 9 THEN 'IX'
    WHEN 10 THEN 'X'
    WHEN 11 THEN 'XI'
    WHEN 12 THEN 'XII'
  END;
  
  v_tahun := EXTRACT(YEAR FROM CURRENT_DATE)::TEXT;
  
  -- Get next number (now safe because of advisory lock)
  SELECT COALESCE(MAX(
    CAST(
      SUBSTRING(nomor_surat FROM '\d+/(\d+)/')
      AS INTEGER
    )
  ), 0) + 1
  INTO v_nomor_urut
  FROM public.surat
  WHERE jenis_surat = p_jenis_surat
    AND EXTRACT(MONTH FROM tanggal_surat) = EXTRACT(MONTH FROM CURRENT_DATE)
    AND EXTRACT(YEAR FROM tanggal_surat) = EXTRACT(YEAR FROM CURRENT_DATE);
  
  -- Generate letter number
  v_nomor_surat := v_kode_surat || '/' || LPAD(v_nomor_urut::TEXT, 2, '0') || '/' || v_bulan_romawi || '/' || v_tahun;
  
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
    NULL
  )
  RETURNING id INTO v_surat_id;
  
  -- Return result as JSON
  SELECT json_build_object(
    'id', v_surat_id,
    'nomor_surat', v_nomor_surat
  ) INTO v_result;
  
  RETURN v_result;
  
  -- Advisory lock is automatically released at transaction end
END;
$function$;